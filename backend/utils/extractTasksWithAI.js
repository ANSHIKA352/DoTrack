async function extractTasksWithAI(text, difficultyLevel = 'beginner') {
  const levelGuidance = {
    beginner: 'Keep tasks very small and easy to start immediately — low effort, low commitment, meant to build initial momentum.',
    moderate: 'Tasks can require slightly more time or discipline than beginner tasks — the person has some consistency already.',
    advanced: 'Tasks can be more demanding, requiring sustained focus or deeper commitment — the person has shown real consistency already.',
  };

  const prompt = `Extract only genuinely actionable advice from the following text (ignore stories, opinions, filler, and sponsor mentions).

The person is at a "${difficultyLevel}" stage with this topic. ${levelGuidance[difficultyLevel]}

Turn each into a SMALL, CONCRETE, SELF-CONTAINED action. A valid task must:
- Be something the person can do alone, right now or today, with no dependency on another person's response or availability
- Have a clear, verifiable finish (you can tell exactly when it's done)
- Be specific enough to act on immediately, not a vague suggestion or general life advice

Good examples: "Write down 3 things you're grateful for", "Set a 10-minute timer and journal", "Turn off phone notifications for 1 hour"
Reject these types (do not include them):
- Vague suggestions: "Evaluate your relationships", "Be more mindful"
- Tasks depending on someone else: "Ask a friend for help", "Talk to your manager"
- Circumstantial/environmental advice with no clear action: "Change your work location", "Surround yourself with positive people"
- Generic self-care platitudes: "Reward yourself for progress", "Be kind to yourself", "Celebrate small wins"

If a piece of advice fails these criteria, either skip it entirely, or rewrite it into a self-contained version if a reasonable one exists.

For each task, decide:
- "daily": a repeatable ongoing habit
- "once": a single specific action

Turn each into a short instruction under 12 words.

Text:
"""
${text}
"""

Respond ONLY with raw JSON, no markdown fences, no preamble, in exactly this shape:
{"tasks": [{"title": "Task text", "frequency": "daily"}, {"title": "Task text", "frequency": "once"}]}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    }
  );

  const data = await response.json();
console.log('Gemini API response:', JSON.stringify(data, null, 2));
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('No response from Gemini');

  const clean = rawText.replace(/```json|```/g, '').trim();
  const parsed = JSON.parse(clean);
  return parsed.tasks || [];
}

export default extractTasksWithAI;