import { REST, Routes } from "discord.js";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

// Load environment variables
const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;     // your bot application's client ID
const guildId = process.env.GUILD_ID;       // your test server ID (optional)

// Load all command files
const commands = [];

const commandsPath = path.join(process.cwd(), "commands");
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith(".js"));

for (const file of commandFiles) {
  const filePath = path.join(commandsPath, file);

  // Convert Windows path to file:// URL
  const url = `file://${filePath.replace(/\\/g, "/")}`;
  const commandModule = await import(url);
  const command = commandModule.default;

  if (!command?.data) {
    console.log(`⚠️ Skipping ${file} — missing "data"`);
    continue;
  }

  commands.push(command.data.toJSON());
}


const rest = new REST({ version: "10" }).setToken(token);

async function deploy() {
  try {
    console.log("📤 Refreshing slash commands...");

    // (Recommended) Register commands in one guild (instant updates)
    await rest.put(
      Routes.applicationGuildCommands(clientId, guildId),
      { body: commands }
    );

    console.log("✅ Slash commands registered successfully!");
  } catch (error) {
    console.error("❌ Error deploying commands:", error);
  }
}

deploy();
