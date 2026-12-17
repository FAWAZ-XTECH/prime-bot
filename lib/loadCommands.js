const fs = require("fs-extra");
const path = require("path");

const commands = new Map();
const aliases = new Map();

let loaded = false;

// ===== LOAD ALL COMMANDS =====
async function loadCommands() {
  if (loaded) return commands;

  const dir = path.join(__dirname, "..", "commands");
  await fs.ensureDir(dir);

  const files = (await fs.readdir(dir)).filter(f => f.endsWith(".js"));

  for (const file of files) {
    try {
      const full = path.join(dir, file);
      // Clear cache so .reload works
      delete require.cache[require.resolve(full)];
      const cmd = require(full);

      if (!cmd || !cmd.name || typeof cmd.execute !== "function") {
        console.log(`[CMD] Skipped ${file} - missing name / execute`);
        continue;
      }

      commands.set(cmd.name.toLowerCase(), cmd);

      // Aliases
      if (Array.isArray(cmd.aliases)) {
        for (const a of cmd.aliases) {
          aliases.set(String(a).toLowerCase(), cmd.name.toLowerCase());
        }
      }

      console.log(`[CMD] Loaded: ${cmd.name} (${file})`);
    } catch (e) {
      console.log(`[CMD] Failed ${file}: ${e.message}`);
    }
  }

  loaded = true;
  return commands;
}

// ===== GET ONE COMMAND =====
function getCommand(name) {
  if (!name) return null;
  name = String(name).toLowerCase();
  if (commands.has(name)) return commands.get(name);
  if (aliases.has(name)) return commands.get(aliases.get(name));
  return null;
}

// ===== GET ALL COMMANDS =====
function getAllCommands() {
  return Array.from(commands.values());
}

// ===== RELOAD ONE COMMAND - .reload =====
async function reloadCommand(name) {
  const dir = path.join(__dirname, "..", "commands");
  const file = name.endsWith(".js") ? name : `${name}.js`;
  const full = path.join(dir, file);

  if (!fs.existsSync(full)) return { success: false, error: "File not found" };

  try {
    delete require.cache[require.resolve(full)];
    const cmd = require(full);
    if (!cmd || !cmd.name || typeof cmd.execute !== "function") {
      return { success: false, error: "Invalid command - missing name / execute" };
    }

    // Remove old aliases
    for (const [alias, target] of aliases.entries()) {
      if (target === cmd.name.toLowerCase()) aliases.delete(alias);
    }

    commands.set(cmd.name.toLowerCase(), cmd);
    if (Array.isArray(cmd.aliases)) {
      for (const a of cmd.aliases) {
        aliases.set(String(a).toLowerCase(), cmd.name.toLowerCase());
      }
    }
    return { success: true, name: cmd.name };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

// ===== RELOAD ALL =====
async function reloadAll() {
  commands.clear();
  aliases.clear();
  loaded = false;
  await loadCommands();
  return commands.size;
}

module.exports = {
  loadCommands,
  getCommand,
  getAllCommands,
  reloadCommand,
  reloadAll,
  commands,
  aliases
};
