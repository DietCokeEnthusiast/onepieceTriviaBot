import { SlashCommandBuilder } from "discord.js";
import OpenAI from "openai";

export default {
  data: new SlashCommandBuilder()
    .setName("trivia")
    .setDescription("Start a One Piece trivia question!")
    .addStringOption(option =>
      option
        .setName("difficulty")
        .setDescription("Select difficulty level")
        .setRequired(true)
        .addChoices(
          { name: "Easy", value: "easy" },
          { name: "Medium", value: "medium" },
          { name: "Hard", value: "hard" }
        )
    ),

  async execute(interaction) {
    await interaction.deferReply();

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });

    const trivia = interaction.client.trivia;
    if (trivia.has(interaction.channel.id)) {
      return interaction.editReply("A trivia game is already running in this channel!");
    }

    const difficulty = interaction.options.getString("difficulty");

    const prompt = `
    You are a One Piece expert.
    Create ONE trivia question from the One Piece anime/manga.
    Difficulty: ${difficulty}
    ONLY respond in this exact format:
    Question: <question>
    Answer: <answer>
    `;

    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }]
      });

      const response = completion.choices[0].message.content;

      const qMatch = response.match(/Question:\s*(.+)/i);
      const aMatch = response.match(/Answer:\s*(.+)/i);

      const question = qMatch?.[1];
      const answer = aMatch?.[1];

      if (!question || !answer) {
        return interaction.editReply("Error generating trivia question.");
      }

      trivia.set(interaction.channel.id, { question, answer, difficulty });

      await interaction.editReply(
        `🧭 **One Piece Trivia! (${difficulty})**\n\n**${question}**\nType your answer in chat!`
      );

    } catch (err) {
      console.error(err);
      await interaction.editReply("Error contacting OpenAI.");
    }
  }
};
