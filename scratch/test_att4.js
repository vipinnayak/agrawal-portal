const testSeconds = async () => {
  const getRes = await (await fetch('https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec')).json();
  console.log('GET serverTime:', getRes.serverTime);
  // How does the server parse `time`?
  // Let's test if action=ping or action=getSource or anything exists
  const actions = ['ping', 'help', 'code', 'version', 'info'];
  for (const act of actions) {
    const r = await (await fetch(`https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec?action=${act}`)).text();
    console.log(`action=${act}:`, r.substring(0, 100));
  }
};
testSeconds();
