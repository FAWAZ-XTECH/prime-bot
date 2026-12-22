
function getParticipant(participants, jid) {
  const target = digits(jid);

  return participants.find(p => {
    const ids = typeof p === "string"
      ? [p]
      : [
          p?.id,
          p?.lid,
          p?.phoneNumber,
          p?.jid,
          p?.pn
        ].filter(Boolean);

    return ids.some(id =>
      normalizeJid(id) === normalizeJid(jid) ||
      (target && digits(id) === target)
    );
  });
}

async function onGroupUpdate(sock, update) {
  try {
    console.log("[WLC EVENT RECEIVED]", JSON.stringify(update));

    if (!update?.id || !Array.isArray(update.participants)) {
      console.log("[WLC] Invalid participant update");
      return;
    }

    const chat = update.id;
    const action = String(update.action || "").toLowerCase();

    console.log("[WLC ACTION]", action);
    console.log("[WLC GROUP]", chat);

    if (!chat.endsWith("@g.us")) return;

    // Only member additions
    if (!["add", "join"].includes(action)) {
      console.log("[WLC SKIP] Unsupported action:", action);
      return;
    }

    if (!isOn(chat)) {
      console.log("[WLC SKIP] Welcome is OFF");
      return;
    }

    for (const item of update.participants) {
      const jid = typeof item === "string"
        ? item
        : item?.id || item?.jid || item?.phoneNumber || item?.lid;

      if (!jid) continue;

      const botIds = [
        sock.user?.id,
        sock.user?.lid
      ].filter(Boolean);

      if (botIds.some(id =>
        normalizeJid(id) === normalizeJid(jid) ||
        (digits(id) && digits(id) === digits(jid))
      )) {
        continue;
      }

      await new Promise(resolve => setTimeout(resolve, 1200));

      if (!isOn(chat)) break;

      console.log("[WLC] New member detected:", jid);

      const sent = await sendWelcome(sock, chat, jid);

      console.log(
        sent
          ? `[WLC SUCCESS] ${jid}`
          : `[WLC FAILED] ${jid}`
      );
    }
  } catch (error) {
    console.log("[WLC EVENT ERROR]", error.stack || error.message);
  }
}
