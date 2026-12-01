const testOut = async () => {
  const getRes = await (await fetch('https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec')).json();
  const serverTime = getRes.serverTime;
  const [sh, sm] = serverTime.split(':').map(Number);
  
  for (let offset = -1; offset <= 3; offset++) {
    let totMin = sh * 60 + sm + offset;
    let h = Math.floor(totMin / 60) % 24;
    let m = totMin % 60;
    let timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

    const res = await (await fetch('https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec', {
      method: 'POST',
      body: JSON.stringify({
        employeeName: 'TEST_PROBE_OUT',
        attendanceType: 'OUT',
        date: getRes.serverDate,
        time: timeStr,
        probeOnly: true
      })
    })).json();

    console.log(`OUT Offset ${offset} (${timeStr}): success=${res.success}, code=${res.code}, msg=${res.message}`);
  }
};
testOut();
