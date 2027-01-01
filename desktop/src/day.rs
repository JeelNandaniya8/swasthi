//! Today, as the computer last heard it. It is kept only on this computer, until the person takes it away.
use chrono::{DateTime, Local, Timelike};
use serde_json::{json, Value};
use std::{fs, io::Write, path::PathBuf};

#[derive(Clone, Debug, PartialEq)]
pub struct Item {
    pub at: DateTime<Local>,
    pub title: String,
}

pub struct Kept {
    file: PathBuf,
    all: Value,
}

impl Kept {
    pub fn open(file: PathBuf) -> Self {
        let all = fs::read(&file).ok().and_then(|raw| serde_json::from_slice(&raw).ok()).filter(Value::is_object).unwrap_or_else(|| json!({}));
        Self { file, all }
    }

    /// The file is readable by this person only, and is never left half written.
    fn save(&self) {
        let Some(folder) = self.file.parent() else { return };
        let fresh = self.file.with_extension("new");
        let wrote = fs::create_dir_all(folder).and_then(|_| {
            let mut how = fs::OpenOptions::new();
            how.write(true).create(true).truncate(true);
            #[cfg(unix)]
            std::os::unix::fs::OpenOptionsExt::mode(&mut how, 0o600);
            how.open(&fresh)?.write_all(self.all.to_string().as_bytes())?;
            fs::rename(&fresh, &self.file)
        });
        if let Err(problem) = wrote {
            eprintln!("today could not be kept: {problem}");
        }
    }

    pub fn key(&self) -> Option<String> {
        self.all["key"].as_str().map(str::to_owned)
    }

    pub fn take_key(&mut self, key: &str) {
        self.all = json!({ "key": key, "speaks": self.all["speaks"] });
        self.save();
    }

    pub fn take_day(&mut self, told: Value, now: DateTime<Local>) {
        self.all["told"] = told;
        self.all["heard"] = json!(now.to_rfc3339());
        self.save();
    }

    pub fn forget(&mut self) {
        self.all = json!({ "speaks": self.all["speaks"] });
        self.save();
    }

    /// The language Swasthi was last seen in. True when it is a new one.
    pub fn hears(&mut self, language: &str) -> bool {
        let fresh = ["en", "gu", "hi"].contains(&language) && self.language() != Some(language);
        if fresh {
            self.all["speaks"] = json!(language);
            self.save();
        }
        fresh
    }

    pub fn heard_today(&self, now: DateTime<Local>) -> bool {
        self.all["heard"].as_str().and_then(moment).is_some_and(|heard| heard.date_naive() == now.date_naive())
    }

    pub fn language(&self) -> Option<&str> {
        self.all["speaks"].as_str().or_else(|| self.all["told"]["language"].as_str())
    }

    /// What is left of today. Yesterday's list is never shown as today's.
    pub fn items(&self, now: DateTime<Local>) -> Vec<Item> {
        if !self.heard_today(now) {
            return vec![];
        }
        let mut found: Vec<Item> = self.all["told"]["items"].as_array().into_iter().flatten()
            .filter_map(|one| Some(Item { at: moment(one["at"].as_str()?)?, title: one["title"].as_str()?.to_owned() }))
            .collect();
        found.sort_by_key(|one| one.at);
        found
    }
}

fn moment(written: &str) -> Option<DateTime<Local>> {
    DateTime::parse_from_rfc3339(written).ok().map(|at| at.with_timezone(&Local))
}

/// A time the way it is said aloud in each language.
pub fn say(at: DateTime<Local>, language: &str) -> String {
    let (hour, minute) = (at.hour(), at.minute());
    let clock = format!("{}:{minute:02}", if hour % 12 == 0 { 12 } else { hour % 12 });
    let part = match hour { 4..=11 => 0, 12..=15 => 1, 16..=19 => 2, _ => 3 };
    match language {
        "gu" => format!("{} {clock}", ["સવારે", "બપોરે", "સાંજે", "રાત્રે"][part]),
        "hi" => format!("{} {clock}", ["सुबह", "दोपहर", "शाम", "रात"][part]),
        _ => format!("{clock} {}", if hour < 12 { "am" } else { "pm" }),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::{Duration, TimeZone};

    fn at(hour: u32, minute: u32) -> DateTime<Local> {
        Local.with_ymd_and_hms(2027, 1, 4, hour, minute, 0).unwrap()
    }

    fn file(name: &str) -> PathBuf {
        std::env::temp_dir().join(format!("swasthi-{}-{name}", std::process::id())).join("day.json")
    }

    #[test]
    fn today_is_kept_in_order_and_gone_tomorrow() {
        let place = file("day");
        let mut kept = Kept::open(place.clone());
        kept.take_key("k");
        kept.take_day(json!({"language": "gu", "items": [
            {"title": "late", "at": at(18, 0).to_rfc3339()}, {"title": "early", "at": at(9, 0).to_rfc3339()}, {"title": "broken", "at": "soon"}]}), at(8, 0));
        let again = Kept::open(place.clone());
        assert_eq!(again.key().as_deref(), Some("k"));
        assert_eq!(again.items(at(8, 30)).iter().map(|one| one.title.as_str()).collect::<Vec<_>>(), ["early", "late"]);
        assert!(again.items(at(8, 30) + Duration::days(1)).is_empty());
        kept.forget();
        let left = Kept::open(place);
        assert!(left.key().is_none() && left.items(at(8, 30)).is_empty());
    }

    #[test]
    fn a_new_person_never_sees_the_last_ones_day() {
        let mut kept = Kept::open(file("person"));
        kept.take_day(json!({"items": [{"title": "theirs", "at": at(9, 0).to_rfc3339()}]}), at(8, 0));
        kept.take_key("another");
        assert!(kept.items(at(8, 0)).is_empty());
        kept.forget();
    }

    #[test]
    fn the_language_stays_when_the_day_is_taken_away() {
        let mut kept = Kept::open(file("language"));
        assert!(kept.hears("gu") && !kept.hears("gu") && !kept.hears("<b>"));
        kept.take_key("k");
        kept.forget();
        assert_eq!(kept.language(), Some("gu"));
    }

    #[cfg(unix)]
    #[test]
    fn only_this_person_can_read_the_file() {
        use std::os::unix::fs::PermissionsExt;
        let place = file("private");
        let mut kept = Kept::open(place.clone());
        kept.take_key("k");
        assert_eq!(fs::metadata(&place).unwrap().permissions().mode() & 0o777, 0o600);
        kept.forget();
    }

    #[test]
    fn times_are_said_aloud() {
        assert_eq!(say(at(17, 30), "gu"), "સાંજે 5:30");
        assert_eq!(say(at(0, 5), "hi"), "रात 12:05");
        assert_eq!(say(at(12, 0), "en"), "12:00 pm");
    }
}
