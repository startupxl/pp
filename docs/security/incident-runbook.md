# Incident runbook: Principle Pitch app

**Decides:** the director of Weekend Launchpad (OPC) Private Limited. **Backup:** [CONFIRM: name and phone]

1. **Write down** the time, what was seen and by whom.
2. **Keep evidence.** Download the app's logs in Hostinger before restarting or redeploying.
3. **Contain it**, with whichever fits:

| Need | How |
|---|---|
| Take the app offline | Hostinger → the Node.js app → Stop |
| Go back to the last good version | `git revert` the bad commit and push `main` |
| Stop AI spending | Revoke the key at OpenAI; the coach then says it isn't available |
| Stop new accounts | Firebase → Authentication → Settings → User actions: turn off sign-up |
| Block one person | Firebase → Authentication → Users → Disable. Their session can last up to an hour more |
| Replace a leaked key | Make a new one at the provider, change it in Hostinger → Environment variables, redeploy, then revoke the old one. Keys: OpenAI, PayPal secret, database password |
| Restore data | Hostinger → Backups. Restore to a second database first and compare |

4. **Tell people in time.** CERT-In within 6 hours for listed incidents (incident@cert-in.org.in); EU or UK regulators within 72 hours if people there are affected; affected people without delay. Notice wording and the incident log are in `docs/compliance/breach-procedure.md` in the marketing repo.
5. **Within two weeks:** write down the cause, the fix, and the test that would have caught it.
