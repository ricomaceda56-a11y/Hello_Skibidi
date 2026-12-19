const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { defineSecret } = require("firebase-functions/params");
const nodemailer = require("nodemailer");
// Secrets live in Google Secret Manager, never in frontend code.
const SMTP_USER = defineSecret("SMTP_USER"), SMTP_PASS = defineSecret("SMTP_PASS"), ADMIN_EMAIL = defineSecret("ADMIN_EMAIL");
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

exports.notifyOnSubmission = onDocumentCreated(
  { document: "submissions/{id}", secrets: [SMTP_USER, SMTP_PASS, ADMIN_EMAIL], region: "asia-southeast1" },
  async event => {
    const d = event.data.data(), x = d.delivery || {};
    const gifts = [...(d.gifts || []), ...(d.otherGift ? ["Other: " + d.otherGift] : [])];
    const t = nodemailer.createTransport({ service: "gmail", auth: { user: SMTP_USER.value(), pass: SMTP_PASS.value() } });
    await t.sendMail({
      from: `Christmas Surprise <${SMTP_USER.value()}>`, to: ADMIN_EMAIL.value(),
      subject: "Skibidi submitted her Christmas wishlist",
      html: `<h2>New submission</h2><p><b>Gifts:</b> ${gifts.map(esc).join(", ")}</p>
        <p><b>Name:</b> ${esc(x.fullName)}<br><b>Address:</b> ${esc(x.address)}, ${esc(x.city)}, ${esc(x.province)}<br>
        <b>Email:</b> ${esc(x.email)}<br><b>Phone:</b> ${esc(x.phone || "-")}<br><b>Notes:</b> ${esc(x.notes || "-")}</p>
        <p>Open your admin dashboard to update the status.</p>`
    });
  });
