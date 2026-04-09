require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const OpenAI = require("openai");

const app = express();
app.use(bodyParser.urlencoded({ extended: false }));

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// 🧠 Contact Tone Mapping
const contactTone = {
  "+919999999999": "formal",     // boss
  "+918888888888": "funny",      // friend
  "+917777777777": "flirty",     // crush 😉
};

// 🧠 Tone Prompts
const tonePrompts = {
  formal: "Reply in a professional and polite tone.",
  funny: "Reply in a funny and casual Hinglish tone.",
  flirty: "Reply in a light flirty Hinglish tone, playful but not cringe.",
  default: "Reply in a friendly Hinglish tone.",
};

app.post("/webhook", async (req, res) => {
  try {
    const incomingMsg = req.body.Body;
    const from = req.body.From;

    console.log("Message from:", from);
    console.log("Message:", incomingMsg);

    // 🎯 Detect tone
    const tone = contactTone[from] || "default";
    const toneInstruction = tonePrompts[tone];

    // 🤖 AI Response
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `
You are Abhijit. 
- You speak in Hinglish.
- Keep replies short (1-2 lines).
- Be natural, not robotic.
- Never over-explain.

${toneInstruction}
          `,
        },
        {
          role: "user",
          content: incomingMsg,
        },
      ],
    });

    const reply = completion.choices[0].message.content;

    console.log("AI Reply:", reply);

    // 🟢 Twilio expects XML response
    res.set("Content-Type", "text/xml");
    res.send(`
      <Response>
        <Message>${reply}</Message>
      </Response>
    `);

  } catch (error) {
    console.error(error);
    res.send("Error");
  }
});

app.listen(process.env.PORT, () => {
  console.log("Server running on port", process.env.PORT);
});