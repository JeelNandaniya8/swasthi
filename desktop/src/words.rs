//! Everything the app itself says, in the three languages of Swasthi.
pub struct Words {
    pub open: &'static str,
    pub write: &'static str,
    pub start: &'static str,
    pub quit: &'static str,
    pub clear: &'static str,
    pub hint: &'static str,
    pub keep: &'static str,
    pub waking: &'static str,
    pub away: &'static str,
}

const EN: Words = Words {
    open: "Open Swasthi", write: "Write something", start: "Start with this computer", quit: "Quit",
    clear: "Nothing else today", hint: "Put it down here", keep: "Enter to take it to Swasthi, Esc to leave it",
    waking: "Opening your day. The first time can take a minute.", away: "No internet right now. Swasthi will open by itself when it is back.",
};
const GU: Words = Words {
    open: "Swasthi ખોલો", write: "કંઈક લખો", start: "કમ્પ્યૂટર સાથે શરૂ થાય", quit: "બંધ કરો",
    clear: "આજે બીજું કંઈ નથી", hint: "અહીં મૂકી દો", keep: "Enter દબાવો એટલે Swasthi માં જશે, Esc દબાવો એટલે રહેવા દેશે",
    waking: "તમારો દિવસ ખૂલે છે. પહેલી વાર એક મિનિટ લાગી શકે.", away: "અત્યારે ઇન્ટરનેટ નથી. આવશે એટલે Swasthi જાતે ખૂલશે.",
};
const HI: Words = Words {
    open: "Swasthi खोलें", write: "कुछ लिखें", start: "कंप्यूटर के साथ शुरू हो", quit: "बंद करें",
    clear: "आज और कुछ नहीं", hint: "यहाँ रख दें", keep: "Enter दबाने पर Swasthi में जाएगा, Esc दबाने पर रहने देगा",
    waking: "आपका दिन खुल रहा है। पहली बार एक मिनट लग सकता है।", away: "अभी इंटरनेट नहीं है। आते ही Swasthi खुद खुल जाएगा।",
};

pub fn words(language: &str) -> &'static Words {
    match language {
        "gu" => &GU,
        "hi" => &HI,
        _ => &EN,
    }
}
