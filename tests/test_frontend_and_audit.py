from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import re


ROOT = Path(__file__).parents[1]


class Inspector(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.buttons_without_name = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if values.get("id"):
            self.ids.append(values["id"])
        if tag == "button" and not any(key in values for key in ("aria-label", "title")):
            self.buttons_without_name.append(values.get("id", "text-button"))


def test_html_has_no_duplicate_ids_and_dashboard_references_exist():
    for path in ROOT.glob("*.html"):
        parser = Inspector()
        text = path.read_text(encoding="utf-8")
        parser.feed(text)
        duplicates = [item for item, count in Counter(parser.ids).items() if count > 1]
        assert not duplicates, f"duplicate ids in {path.name}: {duplicates}"
        if path.name == "dashboard.html":
            references = set(re.findall(r"\$\('([^']+)'\)", text))
            assert not references.difference(parser.ids)


def test_dashboard_has_real_daily_tools_and_localised_navigation():
    text = (ROOT / "dashboard.html").read_text(encoding="utf-8")
    for marker in ("id=\"habits\"", "id=\"journal\"", "id=\"family\"", "id=\"languageSelect\""):
        assert marker in text
    assert "ગુજરાતી" in text
    assert "हिन्दी" in text
    assert "X-CSRF-Token" in text


def test_account_return_path_is_restricted_to_private_pages():
    text = (ROOT / "account.html").read_text(encoding="utf-8")
    assert "destination=target==='/computer'?target:/^" in text
    assert ".test(target)" in text
    assert "location.replace(destination)" in text


def test_account_exposes_explicit_session_duration_choice():
    text = (ROOT / "account.html").read_text(encoding="utf-8")
    assert 'id="signupRemember"' in text
    assert 'id="loginRemember"' in text
    assert "remember:document.getElementById('loginRemember').checked" in text
    assert "remember:document.getElementById('signupRemember').checked" in text
    assert "beforeunload" not in text and "sendBeacon" not in text


def test_chat_has_working_attachment_controls_and_multipart_flow():
    text = (ROOT / "chat.html").read_text(encoding="utf-8")
    for marker in (
        'id="attachButton"', 'id="fileInput"', 'id="attachmentTray"',
        "new FormData()", "body.append('attachments'", "instanceof FormData",
        "message.attachments", 'id="chatMode"', 'id="uploadStatus"',
        "AbortController()", "response.body.getReader()", "request_id",
        "clipboardData", "dataTransfer", "quick-actions", 'id="taskDialog"',
        'id="reminderDialog"', "Save task", "Set reminder",
    ):
        assert marker in text
    assert "application/pdf,image/jpeg,image/png,image/webp" in text
    assert "Simpler" in text and "Deeper" in text and "Quiz me" in text


def test_streaming_grounding_and_saved_study_controls_are_wired():
    text = (ROOT / "chat.html").read_text(encoding="utf-8")
    backend = (ROOT / "app.py").read_text(encoding="utf-8")
    for marker in (
        "function streamChatRequest(url,body,onDelta)",
        "/messages/stream",
        "decoder.decode(value,{stream:true})",
        "id=\"fileOnly\"",
        "Answer from file only",
        "/study-progress",
        "Saved flashcards",
        "Reply stopped.",
        "Reply timed out.",
        "aria-busy",
    ):
        assert marker in text
    for marker in (
        "def stream_gemini_reply(",
        "provider_send(provider_post",
        "X-Accel-Buffering",
        "def extract_pdf_pages(",
        "def persist_streamed_exchange(",
        "chat_attachment_pages",
    ):
        assert marker in backend


def test_live_streaming_is_utf8_low_latency_and_uses_one_composer_control():
    chat = (ROOT / "chat.html").read_text(encoding="utf-8")
    backend = (ROOT / "app.py").read_text(encoding="utf-8")

    for marker in (
        "content_type=\"application/x-ndjson; charset=utf-8\"",
        'response.encoding = "utf-8"',
        "iter_lines(chunk_size=1, decode_unicode=True)",
        "GEMINI_CONTEXT_CHARACTER_LIMIT = 24000",
    ):
        assert marker in backend
    for marker in (
        ".send.stopping",
        "stopping?'■':'↑'",
        "state.activeRequest?.abort()",
        "thinking-dots",
        "function createStreamPainter(message)",
        "function decodeLegacyText(value)",
        "new TextDecoder('utf-8',{fatal:true})",
    ):
        assert marker in chat
    assert 'id="cancelRequest"' not in chat
    assert ".upload-cancel" not in chat


def test_chat_history_titles_and_right_aligned_user_messages_are_wired():
    text = (ROOT / "chat.html").read_text(encoding="utf-8")
    for marker in (
        ".message.user{grid-template-columns:minmax(0,76%) 34px",
        "conversation-copy",
        "conversation-preview",
        "function conversationTitle(text)",
        "function attachmentConversationTitle(mode,files)",
        "firstUserMessage",
        "showTitle(active.title)",
    ):
        assert marker in text


def test_chat_history_sidebar_is_on_the_right_across_breakpoints():
    text = (ROOT / "chat.html").read_text(encoding="utf-8")
    for marker in (
        'grid-template-columns:minmax(0,1fr) var(--sidebar-width)',
        'grid-template-areas:"main sidebar"',
        '.sidebar{grid-area:sidebar',
        'border-left:1px solid var(--line)',
        '.main{grid-area:main',
        'inset:0 0 0 auto',
        'transform:translateX(103%)',
        '.mobile-menu{display:grid;grid-column:3;grid-row:1}',
    ):
        assert marker in text
    assert 'border-right:1px solid var(--line)' not in text
    assert 'transform:translateX(-103%)' not in text


def test_memory_view_edit_and_global_logout_controls_are_wired():
    text = (ROOT / "dashboard.html").read_text(encoding="utf-8") + (ROOT / "known.js").read_text(encoding="utf-8")
    for marker in (
        'id="knownSheet"',
        "'Say it differently'",
        "'Let it sleep'",
        "'/api/memories/'+memory.id",
        'id="logoutAllButton"',
        "'/api/logout-all'",
    ):
        assert marker in text


def test_branded_dialogs_replace_native_prompts_and_confirm_destructive_actions():
    dashboard = (ROOT / "dashboard.html").read_text(encoding="utf-8")

    assert not re.search(r"(?<![.\w])(?:confirm|prompt|alert)\s*\(", dashboard)
    for marker in (
        'id="confirmDialog"',
        'id="confirmTitle"',
        'id="confirmMessage"',
        "function confirmAction(",
        "function finishConfirm(",
        'id="habitDialog"',
        'id="habitEditForm"',
        "await confirmAction({title:'Delete this task?'",
        "await confirmAction({title:'Delete this reminder?'",
        "await confirmAction({title:'Delete this habit?'",
        "await confirmAction({title:'Delete this journal entry?'",
        "await confirmAction({title:'Delete this check-in?'",
        "await confirmAction({title:'Log out every device?'",
    ):
        assert marker in dashboard


def test_semantic_toasts_and_mobile_dialog_sheets_match_the_brand():
    for name in ("dashboard.html", "chat.html"):
        text = (ROOT / name).read_text(encoding="utf-8")
        for marker in (
            'class="toast-icon"',
            "function toastTone(",
            ".toast.success",
            ".toast.warning",
            ".toast.error",
            "aria-live",
            "max-height:92dvh",
            "border-radius:24px 24px 0 0",
        ):
            assert marker in text, f"{marker} missing from {name}"


def test_conversation_exports_keep_text_and_add_safe_branded_print_layout():
    chat = (ROOT / "chat.html").read_text(encoding="utf-8")

    for marker in (
        'id="exportAction">Export text',
        'id="printAction">Print / save PDF',
        "function loadAllConversationMessages(id)",
        "function exportConversation()",
        "function exportPrintableConversation()",
        "window.open('about:blank','_blank')",
        "preview.opener=null",
        ".print-message.user{justify-content:flex-end}",
        "message.role==='user'?'You':'Swasthi'",
        "renderMarkdown(rendered,copy)",
        "paragraph.textContent=copy",
        "preview.print()",
        "type:'text/plain;charset=utf-8'",
    ):
        assert marker in chat
    assert "doc.write(`" not in chat


def test_only_gemini_provider_and_no_committed_secrets():
    source_files = [
        path for path in ROOT.rglob("*")
        if path.is_file() and ".git" not in path.parts
        and "__pycache__" not in path.parts and "tests" not in path.parts
    ]
    combined = "\n".join(path.read_text(encoding="utf-8", errors="ignore") for path in source_files)
    assert "generativelanguage.googleapis.com" in combined
    forbidden = ["api.openai.com", "anthropic.com/v1", "api.groq.com", "sk-proj-"]
    assert not [value for value in forbidden if value.lower() in combined.lower()]
    assert not re.search(r"postgres(?:ql)?://[^\s:@]+:[^\s@]+@", combined, re.I)


def test_service_worker_never_caches_api_responses():
    text = (ROOT / "service-worker.js").read_text(encoding="utf-8")
    assert 'NO_CACHE_PATHS' in text
    assert '"/dashboard"' not in text.split("const APP_SHELL", 1)[1].split("];", 1)[0]
    assert re.search(r'saathi-shell-[0-9a-f]+', text)


def test_interactive_pages_have_visible_keyboard_focus():
    for name in ("account.html", "chat.html", "dashboard.html", "landing.css"):
        text = (ROOT / name).read_text(encoding="utf-8")
        assert ":focus-visible" in text, name
    assert ":focus-visible" in (ROOT / "public.css").read_text(encoding="utf-8")


def test_landing_questions_screens_and_languages_are_accessible():
    text = (ROOT / "saathi.html").read_text(encoding="utf-8")
    assert text.count("<details>") == text.count("<summary>") == 3
    assert all(f'data-lang="{lang}"' in text for lang in ("en", "gu", "hi"))
    shots = re.findall(r'<img src="/landing-(\w+)-en\.webp" data-shot="(\w+)" alt="[^"]+"', text)
    assert len(shots) == 7
    for name, key in shots:
        assert name == key
        assert all((ROOT / f"landing-{name}-{lang}.webp").is_file() for lang in ("en", "gu", "hi"))


def test_launch_readiness_files_are_wired():
    workflow = (ROOT / ".github" / "workflows" / "ci.yml").read_text(encoding="utf-8")
    render = (ROOT / "render.yaml").read_text(encoding="utf-8")
    smoke = (ROOT / "scripts" / "smoke_test.py").read_text(encoding="utf-8")
    assert "pytest -q" in workflow
    assert "scripts/check_javascript.sh" in workflow
    assert "healthCheckPath: /api/health" in render
    assert "sync: false" in render
    assert '"/app.py"' in smoke and '"/api/health?database=1"' in smoke
    backend = (ROOT / "app.py").read_text(encoding="utf-8")
    release = re.search(r'^RELEASE_ID = "([^"]+)"', backend, re.MULTILINE).group(1)
    assert f'EXPECTED_RELEASE = "{release}"' in smoke


def test_interface_polish_has_readable_core_typography_and_balanced_chat_header():
    dashboard = (ROOT / "dashboard.html").read_text(encoding="utf-8")
    chat = (ROOT / "chat.html").read_text(encoding="utf-8")
    account = (ROOT / "account.html").read_text(encoding="utf-8")
    public = (ROOT / "public.css").read_text(encoding="utf-8")

    for marker in (
        "--accent:#5b7cfa",
        ".nav button,.nav a{min-height:46px",
        "font-size:13px",
        ".metric span{font-size:12px",
    ):
        assert marker in dashboard
    for marker in (
        "grid-template-columns:minmax(120px,1fr) minmax(0,560px) minmax(120px,1fr)",
        ".chat-heading{grid-column:2",
        ".top-actions{grid-column:3;justify-self:end",
        ".brand-row #closeSidebar{display:none}",
        ".brand-row #closeSidebar{display:grid}",
        "background:linear-gradient(135deg,var(--accent),var(--accent-deep))",
    ):
        assert marker in chat
    assert "height:52px" in account and "font-size:22px" in account
    assert not re.search(r"font-size:(?:[0-9]|1[0-5])px", account), "Sign-in text stays readable for older eyes"
    assert all(f'data-lang="{lang}"' in account for lang in ("en", "gu", "hi"))
    assert "font-size:19px" in public and "text-transform:uppercase" not in public
    assert 'aria-controls="sidebar" aria-expanded="false"' in chat
    assert 'aria-controls="sidebar" aria-expanded="false"' in dashboard
    assert "function setNavigation(open)" in dashboard


def test_chat_experience_features_are_real_and_safely_rendered():
    chat = (ROOT / "chat.html").read_text(encoding="utf-8")
    landing = (ROOT / "saathi.html").read_text(encoding="utf-8")

    for marker in (
        "function renderMarkdown(target,text)",
        "document.createTextNode",
        "function parseQuiz(text)",
        "function parseFlashcards(text)",
        "function progressiveReveal(message)",
        "window.openVoiceCall=",
        "SpeechRecognition||window.webkitSpeechRecognition",
        "speechSynthesis",
        "Sources read when this reply was created",
        "exact page not confirmed",
        "/feedback",
    ):
        assert marker in chat
    assert "content.innerHTML=message.content" not in chat.replace(" ", "")
    assert "function formatBubbleText(element,text)" in landing
    assert "bubble.textContent=text" not in landing


def test_new_conversation_control_is_clear_and_does_not_duplicate_blank_chats():
    chat = (ROOT / "chat.html").read_text(encoding="utf-8")

    button = re.search(r'<button\b[^>]*id="newChat"[^>]*>', chat).group()
    assert 'type="button"' in button
    assert 'aria-label="New chat"' in button
    assert 'id="topNewChat"' not in chat
    assert "active?.title==='New conversation'&&!state.messages.length" in chat
    assert "document.getElementById('newChat').addEventListener('click',createConversation)" in chat


def test_quiz_and_flashcard_prompts_have_machine_readable_boundaries():
    backend = (ROOT / "app.py").read_text(encoding="utf-8")
    for marker in ("[QUIZ]", "[/QUIZ]", "[FLASHCARDS]", "[/FLASHCARDS]"):
        assert marker in backend


def test_dependencies_are_reproducible_and_scheduled_for_review():
    requirements = (ROOT / "requirements.txt").read_text(encoding="utf-8")
    development = (ROOT / "requirements-dev.txt").read_text(encoding="utf-8")
    dependabot = (ROOT / ".github" / "dependabot.yml").read_text(encoding="utf-8")
    render = (ROOT / "render.yaml").read_text(encoding="utf-8")
    assert all("==" in line for line in requirements.splitlines() if line.strip())
    assert re.search(r"(?m)^pypdf==\d+\.\d+\.\d+$", requirements)
    assert "pytest==" in development
    assert "package-ecosystem: pip" in dependabot
    assert "package-ecosystem: github-actions" in dependabot
    assert "startCommand: gunicorn --worker-class gthread --workers 1 --threads 8 --timeout 120 app:app" in render


def test_app_icons_exist_for_phones_and_nothing_else_is_served():
    import json
    import struct

    from app import app
    client = app.test_client()
    manifest = json.loads((ROOT / "manifest.webmanifest").read_text(encoding="utf-8"))
    for icon in manifest["icons"]:
        assert client.get(icon["src"]).status_code == 200, icon["src"]
    for size in (180, 192, 512):
        assert struct.unpack(">II", client.get(f"/icon-{size}.png").data[16:24]) == (size, size)
    assert client.get("/icon-badge.png").status_code == 200
    assert client.get("/icon-other.png").status_code == 404
    assert {"any", "maskable"} <= {icon["purpose"] for icon in manifest["icons"]}


def test_place_is_available_only_where_urgent_help_lives():
    from app import app
    client = app.test_client()
    with client.session_transaction() as signed_in:
        signed_in["user_id"] = 1
    assert "geolocation=(self)" in client.get("/dashboard").headers["Permissions-Policy"]
    for path in ("/", "/privacy", "/offline.html"):
        assert "geolocation=()" in client.get(path).headers["Permissions-Policy"], path
    # Logging out forgets every copy that was kept on the device.
    recovery = (ROOT / "recovery.js").read_text(encoding="utf-8")
    forget = recovery[recovery.index("function forgetAccount"):].split("\n", 1)[0]
    assert "removeItem(key)" in forget
    for key in ("swasthi-urgent", "swasthi-week", "swasthi-keep-week", "swasthi-later", "swasthi-was-away"):
        assert f"'{key}'" in forget, key
