import { Client, GatewayIntentBits } from "discord.js";
import OpenAI from "openai";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";

dotenv.config();

// Discord client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Track ongoing trivia per channel
const trivia = new Map();

/*==================================================
  1. LOAD SLASH COMMANDS
==================================================*/
client.commands = new Map();

client.trivia = trivia; // Make trivia map accessible in commands

const commandsPath = path.join(process.cwd(), "commands");
const commandFiles = fs.readdirSync(commandsPath);

for (const file of commandFiles) {
  const command = await import(`./commands/${file}`);
  client.commands.set(command.default.data.name, command.default);
}

client.on("ready", () => {
  console.log(`Logged in as ${client.user.tag}`);
});

/*==================================================
  2. SLASH COMMAND HANDLER
==================================================*/
client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error(error);
    await interaction.reply({
      content: "There was an error executing this command.",
      ephemeral: true,
    });
  }
});

/*==================================================
  3. MESSAGE COMMANDS (Your existing !trivia logic)
==================================================*/
client.on("messageCreate", async (message) => {
  if (message.author.bot) return;

  const game = client.trivia.get(message.channel.id);
  if (!game) return; // no active trivia in this channel

  const userGuess = message.content;
  
  try {
    // Ask AI to judge if the user's guess is correct
    const checkPrompt = `
    You are a One Piece trivia judge.
    Question: "${game.question}"
    Correct Answer: "${game.answer}"
    User Guess: "${userGuess}"
    Respond ONLY with "CORRECT" if the guess is correct, otherwise "INCORRECT".
    `;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: checkPrompt }]
    });

    const result = completion.choices[0].message.content.trim().toUpperCase();


  // Checking incluse of guuess must go before it checks against AI again


    if (userGuess.includes("i give up")) {

      
        client.trivia.delete(message.channel.id);
        return message.reply(`The correct answer was **${game.answer}**. Better luck next time!`);

    }




    if (result === "CORRECT") {
      client.trivia.delete(message.channel.id);
      return message.reply(`🏆 **Correct!** The answer was **${game.answer}**!`);
    } else {
      // Always reply if incorrect
      return message.reply(`❌ **Incorrect!** Try again!`);
    }

  } catch (err) {
    console.error("AI check error:", err);



    if (userGuess.toLowerCase().includes(game.answer.toLowerCase())) {
      client.trivia.delete(message.channel.id);
      return message.reply(`🏆 **Correct!** The answer was **${game.answer}**!`);
    } else {
      return message.reply(`❌ **Incorrect!** Try again!`);
    }
  }
});



// Log in
client.login(process.env.DISCORD_TOKEN);
