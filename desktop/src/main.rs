//! Swasthi on a computer: the same Swasthi in its own window, the day by the clock, and one key to put something down.
//! The website cannot reach into the computer. It can only ask for the few things in `asked`, by address.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod day;
mod sun;
mod words;

use chrono::{DateTime, Duration, Local, Timelike};
use day::{say, Kept};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{collections::HashSet, sync::Mutex, thread, time};
use tauri::{
    image::Image,
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    webview::{DownloadEvent, NewWindowResponse},
    AppHandle, Manager, Url, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent,
};
use tauri_plugin_autostart::ManagerExt as _;
use tauri_plugin_deep_link::DeepLinkExt as _;
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt as _, Modifiers, Shortcut, ShortcutState};
use tauri_plugin_notification::NotificationExt as _;
use tauri_plugin_opener::OpenerExt as _;

const HOME: &str = "https://saathi-md5w.onrender.com";
const LONGEST: usize = 4000;

struct Desk {
    kept: Mutex<Kept>,
    /// The half of a browser log in that never leaves this computer.
    proof: Mutex<Option<String>>,
    /// Where to go as soon as the site answers.
    next: Mutex<Option<String>>,
    told: Mutex<HashSet<String>>,
    reached: Mutex<bool>,
}

fn home() -> String {
    // Only a build made for testing may look anywhere else.
    if cfg!(debug_assertions) { std::env::var("SWASTHI_HOME").unwrap_or_else(|_| HOME.into()) } else { HOME.into() }
}

fn language(app: &AppHandle) -> String {
    let desk = app.state::<Desk>();
    let kept = desk.kept.lock().unwrap();
    kept.language().map(str::to_owned).unwrap_or_else(|| std::env::var("LANG").unwrap_or_default().chars().take(2).collect())
}

fn show(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

/// Goes to a page of Swasthi now, or as soon as it can be reached.
fn go(app: &AppHandle, path: &str) {
    let desk = app.state::<Desk>();
    if *desk.reached.lock().unwrap() {
        if let (Some(window), Ok(mut url)) = (app.get_webview_window("main"), Url::parse(&(home() + path))) {
            // Other words after the # alone would not load the page again. phone.js takes this mark off at once, so it always differs.
            url.query_pairs_mut().append_pair("in", "app");
            let _ = window.navigate(url);
        }
    } else {
        *desk.next.lock().unwrap() = Some(path.to_owned());
    }
    show(app);
}

fn encode(words: &str) -> String {
    words.bytes().map(|one| if one.is_ascii_alphanumeric() { (one as char).to_string() } else { format!("%{one:02X}") }).collect()
}

/// The words wait in the box on the Today page until the person presses Save. They stay after the #, so the server does not see them.
#[tauri::command]
fn give(app: AppHandle, words: String) {
    let plain: String = words.trim().chars().take(LONGEST).collect();
    leave(app.clone());
    if !plain.is_empty() {
        go(&app, &format!("/dashboard#share={}", encode(&plain)));
    }
}

#[tauri::command]
fn leave(app: AppHandle) {
    if let Some(window) = app.get_webview_window("write") {
        let _ = window.hide();
    }
}

/// What the two small pages inside the app show.
#[tauri::command]
fn now(app: AppHandle) -> Value {
    let (language, at) = (language(&app), Local::now());
    let said = words::words(&language);
    let desk = app.state::<Desk>();
    let kept = desk.kept.lock().unwrap();
    let left: Vec<Value> = kept.items(at).iter().filter(|one| one.at > at - Duration::minutes(5))
        .map(|one| json!({"when": say(one.at, &language), "what": one.title})).collect();
    json!({"language": language, "hint": said.hint, "keep": said.keep, "waking": said.waking, "away": said.away, "left": left})
}

fn write(app: &AppHandle) {
    let window = app.get_webview_window("write").map(Ok).unwrap_or_else(|| {
        WebviewWindowBuilder::new(app, "write", WebviewUrl::App("write.html".into()))
            .title("Swasthi").inner_size(640.0, 132.0).resizable(false).decorations(false)
            .always_on_top(true).skip_taskbar(true).center().visible(false).build()
    });
    if let Ok(window) = window {
        if window.is_visible().unwrap_or(false) {
            let _ = window.hide();
            return;
        }
        let _ = window.show();
        let _ = window.center();
        let _ = window.set_focus();
        let _ = window.eval("window.dispatchEvent(new Event('swasthi-write'))");
    }
}

fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|one| format!("{one:02x}")).collect()
}

/// Logging in happens in the person's own browser, where their passwords and Google account already are.
fn log_in(app: &AppHandle) {
    let mut secret = [0u8; 32];
    if getrandom::fill(&mut secret).is_err() {
        return;
    }
    let proof = hex(&secret);
    let seal = hex(&Sha256::digest(proof.as_bytes()));
    *app.state::<Desk>().proof.lock().unwrap() = Some(proof);
    let _ = app.opener().open_url(format!("{}/computer#{seal}", home()), None::<&str>);
}

/// The browser came back with its half. Without the proof kept here it opens nothing.
fn came_back(app: &AppHandle, url: &Url) {
    let code = url.query_pairs().find(|(name, _)| name == "code").map(|(_, value)| value.into_owned());
    let clean = |code: &String| code.len() < 600 && code.chars().all(|one| one.is_ascii_alphanumeric() || "-_.".contains(one));
    if url.scheme() != "swasthi" || url.host_str() != Some("enter") {
        return;
    }
    let proof = app.state::<Desk>().proof.lock().unwrap().take();
    match (code.filter(clean), proof) {
        (Some(code), Some(proof)) => go(app, &format!("/account#enter={code}~{proof}")),
        _ => show(app),
    }
}

/// The only things the page can ask of the computer.
fn asked(app: &AppHandle, url: &Url) {
    match url.host_str() {
        Some("login") => log_in(app),
        Some("day") => {
            if let Some((_, key)) = url.query_pairs().find(|(name, value)| name == "key" && value.len() < 600) {
                app.state::<Desk>().kept.lock().unwrap().take_key(&key);
                hear(app.clone());
            }
        }
        Some("away") => {
            app.state::<Desk>().kept.lock().unwrap().forget();
            paint(app);
        }
        _ => {}
    }
}

/// Asks once for today. Called in the morning and after a visit, never on a timer.
fn hear(app: AppHandle) {
    thread::spawn(move || {
        let Some(key) = app.state::<Desk>().kept.lock().unwrap().key() else { return };
        let reply = ureq::get(home() + "/api/phone/day").header("Authorization", format!("Bearer {key}"))
            .config().timeout_global(Some(time::Duration::from_secs(100))).build().call();
        let desk = app.state::<Desk>();
        match reply {
            Ok(mut reply) => {
                if let Some(told) = reply.body_mut().read_to_string().ok().and_then(|raw| serde_json::from_str::<Value>(&raw).ok()).filter(|told| told["items"].is_array()) {
                    let mut kept = desk.kept.lock().unwrap();
                    // The person may have taken the day away while the answer was on its way.
                    if kept.key().as_deref() == Some(key.as_str()) {
                        kept.take_day(told, Local::now());
                    }
                }
            }
            Err(ureq::Error::StatusCode(401)) => desk.kept.lock().unwrap().forget(),
            Err(_) => {}
        }
        paint(&app);
    });
}

/// The menu and the small sun by the clock.
fn paint(app: &AppHandle) {
    let handle = app.clone();
    let _ = app.run_on_main_thread(move || {
        if let Err(problem) = dress(&handle) {
            eprintln!("the picture by the clock could not be drawn: {problem}");
        }
    });
}

fn dress(app: &AppHandle) -> tauri::Result<()> {
    let at = Local::now();
    let language = language(app);
    let said = words::words(&language);
    let (next, asks) = {
        let desk = app.state::<Desk>();
        let kept = desk.kept.lock().unwrap();
        let next = kept.items(at).into_iter().find(|one| one.at > at - Duration::minutes(5));
        (next.map(|one| format!("{}  {}", say(one.at, &language), one.title)), kept.heard_today(at))
    };
    let menu = Menu::new(app)?;
    if asks || next.is_some() {
        menu.append(&MenuItem::with_id(app, "next", next.as_deref().unwrap_or(said.clear).replace('&', "&&"), next.is_some(), None::<&str>)?)?;
        menu.append(&PredefinedMenuItem::separator(app)?)?;
    }
    menu.append(&MenuItem::with_id(app, "write", said.write, true, Some("CmdOrCtrl+Shift+Space"))?)?;
    menu.append(&MenuItem::with_id(app, "open", said.open, true, None::<&str>)?)?;
    menu.append(&CheckMenuItem::with_id(app, "start", said.start, true, app.autolaunch().is_enabled().unwrap_or(false), None::<&str>)?)?;
    menu.append(&PredefinedMenuItem::separator(app)?)?;
    menu.append(&MenuItem::with_id(app, "quit", said.quit, true, None::<&str>)?)?;
    let picture = Image::new_owned(sun::picture(at.hour() as f32 + at.minute() as f32 / 60.0), sun::SIDE, sun::SIDE);
    if let Some(tray) = app.tray_by_id("sun") {
        tray.set_icon(Some(picture))?;
        tray.set_menu(Some(menu))?;
        tray.set_tooltip(Some(next.as_deref().unwrap_or("Swasthi")))?;
    } else {
        TrayIconBuilder::with_id("sun").icon(picture).menu(&menu).tooltip("Swasthi").show_menu_on_left_click(cfg!(target_os = "macos"))
            .on_menu_event(|app, event| match event.id().as_ref() {
                "next" | "open" => show(app),
                "write" => write(app),
                "start" => {
                    let start = app.autolaunch();
                    let _ = if start.is_enabled().unwrap_or(false) { start.disable() } else { start.enable() };
                    paint(app);
                }
                "quit" => app.exit(0),
                _ => {}
            })
            .on_tray_icon_event(|tray, event| {
                if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                    if !cfg!(target_os = "macos") { show(tray.app_handle()) }
                }
            })
            .build(app)?;
    }
    Ok(())
}

/// Says each thing once, at its time. Something more than five minutes old is left in peace.
fn remind(app: &AppHandle, at: DateTime<Local>) {
    let language = language(app);
    let desk = app.state::<Desk>();
    let due: Vec<_> = desk.kept.lock().unwrap().items(at).into_iter().filter(|one| one.at <= at && at - one.at < Duration::minutes(5)).collect();
    for one in due {
        if desk.told.lock().unwrap().insert(format!("{}{}", one.at, one.title)) {
            let _ = app.notification().builder().title(one.title).body(say(one.at, &language)).show();
        }
    }
}

fn keep_time(app: AppHandle) {
    thread::spawn(move || {
        let (mut painted, mut asked_on, mut tries) = (None, None, 0);
        loop {
            let at = Local::now();
            remind(&app, at);
            if painted != Some((at.hour(), at.minute() / 5)) {
                painted = Some((at.hour(), at.minute() / 5));
                paint(&app);
                let waits = { let desk = app.state::<Desk>(); let kept = desk.kept.lock().unwrap(); kept.key().is_some() && !kept.heard_today(at) };
                if asked_on != Some(at.date_naive()) {
                    (asked_on, tries) = (Some(at.date_naive()), 0);
                }
                // Nights are left in peace, and a computer without internet does not keep knocking.
                if waits && at.hour() >= 5 && tries < 6 {
                    tries += 1;
                    hear(app.clone());
                }
            }
            thread::sleep(time::Duration::from_secs(20));
        }
    });
}

/// The server sleeps when nobody needs it. Until it answers, the window shows the sky and what is left of today.
fn reach(app: AppHandle) {
    thread::spawn(move || {
        for turn in 0u64.. {
            let awake = ureq::get(home() + "/api/health").config().timeout_global(Some(time::Duration::from_secs(90))).build().call().is_ok();
            let desk = app.state::<Desk>();
            if awake {
                *desk.reached.lock().unwrap() = true;
                let path = desk.next.lock().unwrap().take().unwrap_or_else(|| "/dashboard".into());
                if let (Some(window), Ok(url)) = (app.get_webview_window("main"), Url::parse(&(home() + &path))) {
                    let _ = window.navigate(url);
                }
                return;
            }
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.eval("window.dispatchEvent(new Event('swasthi-away'))");
            }
            thread::sleep(time::Duration::from_secs((4 + turn * 4).min(60)));
        }
    });
}

fn open_window(app: &AppHandle, hidden: bool) -> tauri::Result<WebviewWindow> {
    let (mine, page) = (app.clone(), app.clone());
    let origin = Url::parse(&home()).expect("the address of Swasthi").origin();
    let outside = |app: &AppHandle, url: &Url| {
        if ["http", "https", "mailto", "tel", "sms", "upi", "whatsapp"].contains(&url.scheme()) {
            let _ = app.opener().open_url(url.as_str(), None::<&str>);
        }
    };
    let window = WebviewWindowBuilder::new(app, "main", WebviewUrl::App("wait.html".into()))
        .title("Swasthi").inner_size(1120.0, 780.0).min_inner_size(380.0, 560.0).center().visible(!hidden)
        .initialization_script(format!("if(location.origin==='{}')Object.defineProperty(window,'SwasthiDesk',{{value:'{}'}})", home(), env!("CARGO_PKG_VERSION")))
        .on_navigation(move |url| {
            if url.scheme() == "swasthi-desk" {
                asked(&mine, url);
                return false;
            }
            if url.origin() == origin || ["tauri", "about", "blob"].contains(&url.scheme()) || url.host_str() == Some("tauri.localhost") {
                return true;
            }
            // Google draws its button in a small frame of its own. That is not the person going anywhere.
            if url.host_str() == Some("accounts.google.com") && url.path().starts_with("/gsi/") {
                return true;
            }
            outside(&mine, url);
            false
        })
        .on_new_window(move |url, _| {
            outside(&page, &url);
            NewWindowResponse::Deny
        })
        .on_download(|webview, event| {
            if let DownloadEvent::Requested { destination, .. } = event {
                if let (Ok(folder), Some(name)) = (webview.path().download_dir(), destination.file_name()) {
                    *destination = folder.join(name);
                }
            }
            true
        })
        .build()?;
    Ok(window)
}

fn main() {
    let quick = Shortcut::new(Some(if cfg!(target_os = "macos") { Modifiers::SUPER } else { Modifiers::CONTROL } | Modifiers::SHIFT), Code::Space);
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| show(app)))
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_autostart::init(Default::default(), Some(vec!["--quiet"])))
        .plugin(tauri_plugin_global_shortcut::Builder::new().with_handler(move |app, pressed, event| {
            if pressed == &quick && event.state() == ShortcutState::Pressed {
                write(app);
            }
        }).build())
        .invoke_handler(tauri::generate_handler![give, leave, now])
        .setup(move |app| {
            let handle = app.handle().clone();
            app.manage(Desk {
                kept: Mutex::new(Kept::open(app.path().app_local_data_dir()?.join("day.json"))),
                proof: Mutex::default(), next: Mutex::default(), told: Mutex::default(), reached: Mutex::default(),
            });
            open_window(&handle, std::env::args().any(|one| one == "--quiet"))?;
            // A desktop without a place for it still gets the window.
            if let Err(problem) = dress(&handle) {
                eprintln!("no picture by the clock: {problem}");
            }
            // Some desktops keep global keys for themselves. The menu still has the same door.
            if let Err(problem) = app.global_shortcut().register(quick) {
                eprintln!("the quick key is taken: {problem}");
            }
            #[cfg(target_os = "linux")]
            let _ = app.deep_link().register_all();
            let back = handle.clone();
            app.deep_link().on_open_url(move |event| event.urls().iter().for_each(|url| came_back(&back, url)));
            reach(handle.clone());
            keep_time(handle);
            Ok(())
        })
        .on_window_event(|window, event| match event {
            WindowEvent::CloseRequested { api, .. } => {
                api.prevent_close();
                let _ = window.hide();
                if window.label() == "main" {
                    hear(window.app_handle().clone());
                }
            }
            // Turning away from Swasthi is when its own small words are needed, so they take the language it was in.
            WindowEvent::Focused(false) if window.label() == "main" => {
                let app = window.app_handle().clone();
                if let Some(page) = window.app_handle().get_webview_window("main").filter(|_| *app.state::<Desk>().reached.lock().unwrap()) {
                    let _ = page.eval_with_callback("document.documentElement.lang", move |said| {
                        if app.state::<Desk>().kept.lock().unwrap().hears(said.trim_matches('"')) {
                            paint(&app);
                        }
                    });
                }
            }
            WindowEvent::Focused(false) if window.label() == "write" => {
                let _ = window.hide();
            }
            _ => {}
        })
        .build(tauri::generate_context!())
        .expect("Swasthi could not start")
        .run(|_app, _event| {
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen { .. } = _event {
                show(_app);
            }
        });
}
