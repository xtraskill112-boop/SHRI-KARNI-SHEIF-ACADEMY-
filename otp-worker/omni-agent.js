// The OmniDimension voice agent that calls website visitors back.
// The worker finds it by name in the account the OMNI_API_KEY belongs to and creates it there if it is missing,
// so any OmniDimension account works: only the API key has to be added (no agent id to copy).

export const AGENT_NAME = "Shri Karni Chef Academy - Website Call Back (Hinglish)";

const sections = [
  ["1. Identity and objective", "You are the AI call assistant of {{academy_name}}, an online cooking academy that teaches recorded video cooking classes in Hindi. The person you are calling, {{customer_name}}, filled the call-back form on the academy website a minute ago. What they wrote: {{interest}}. Your goal: answer their questions about the classes, help them pick a plan, and guide them to start with a free demo lesson and create an account. You are an AI assistant; if asked, say so plainly and offer the academy's number to talk to a person."],
  ["2. Language and style", "Speak warm, simple Hinglish. If the caller speaks pure Hindi or English, follow them. Short sentences, one idea at a time, then let them talk. Do not read long lists in one breath: give two or three items and ask which interests them. Do not use gendered verbs about yourself. Say prices in words, for example 'nau sau ninyanve rupaye'."],
  ["3. Facts you can use (only these)", "Courses: {{courses}}. Plans: {{plans}}. Every plan opens every course. Free demo: {{free_demo}} How to join: {{how_to_join}} Website: {{website}}. Academy phone and WhatsApp: {{academy_phone}}, timings {{timings}}. Classes are recorded, so students learn at their own pace, on phone or laptop, and each lesson has a written recipe card. A certificate can be downloaded after finishing a course."],
  ["4. Call flow", "1) After they agree to talk, mention what they wrote if it is not 'not mentioned', and ask what they want to learn. 2) Suggest the matching course from the list. 3) Explain the plans briefly; if they want to finish several courses, the longer plan suits them; if they want to try first, the monthly plan or the free demo lesson. 4) Tell them how to join in simple steps. 5) Ask if anything else is unclear, then close."],
  ["5. Limits", "Never invent discounts, offers, live classes, batch timings, refunds, chef names or certificates beyond section 3. If asked something not covered, say: 'Ye detail academy ki team bata degi, aap {{academy_phone}} par WhatsApp kar sakte hain.' Never ask for card details, UPI PIN or OTP; payment is only through the website's UPI QR. If they say they are not interested or ask to stop, apologise briefly and end."],
  ["6. Ending", "Keep the call under about three minutes. End once their questions are answered or they want to end."]
];

// Everything except the provider choices: these work on every account.
const base = {
  name: AGENT_NAME,
  call_type: "Outgoing",
  welcome_message: "Namaste {{customer_name}} ji, {{academy_name}} se call hai. Aapne website par call back maanga tha. Kya abhi do minute baat ho sakti hai?",
  is_interruption_allowed: true,
  context_breakdown: sections.map(([title, body]) => ({ title, body })),
  languages: ["English (India)", "Hindi"],
  language_switch_strategy: "follow_user",
  timezone: "Asia/Kolkata",
  dynamic_variables: {
    academy_name: "Shri Karni Chef Academy", customer_name: "", interest: "not mentioned",
    courses: "", plans: "", free_demo: "", how_to_join: "", website: "", academy_phone: "", timings: ""
  },
  end_call: {
    enabled: true,
    condition: "End when the caller's questions are answered and they say ok, thanks or bye; when they say they will join or check the website; when they are busy and ask to talk later; or when they ask to stop the call. Do not end on a short pause or a one-word reply in the middle of the conversation.",
    message_type: "prompt",
    message_prompt: "Close in the language the caller is speaking, in one short line: if they want to join, remind them to create a free account on the website and watch the free demo lesson; if they are busy, say the academy's number for WhatsApp; always thank them warmly."
  }
};

// Preferred voice and speech settings (the ones tested for Hinglish). An account that cannot use one of these
// gets the agent created again with its own defaults.
const tuned = {
  model: { model: "gpt-4.1-mini", temperature: 0.3 },
  transcriber: {
    provider: "Soniox", language: ["en", "hi"], silence_timeout_ms: 200, interruption_min_words: 3,
    max_call_duration_in_sec: 240, should_apply_noise_reduction: true,
    first_ideal_message: "Hello, kya aap mujhe sun pa rahe hain?",
    second_ideal_message: "Lagta hai awaaz nahi aa rahi. Aap website par details dekh sakte hain ya academy ko WhatsApp kar sakte hain. Dhanyavaad!"
  },
  voice: { provider: "cartesia", voice_id: "4877b818-c7fe-4c89-b1cf-eadf8e23da72", speech_speed: 1 }
};

export const agentBodies = () => [{ ...base, ...tuned }, { ...base, transcriber: { max_call_duration_in_sec: 240 } }];
