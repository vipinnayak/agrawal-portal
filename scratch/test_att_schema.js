const inspectSuccess = async () => {
  const getRes = await (await fetch('https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec')).json();
  const serverTime = getRes.serverTime;
  const [sh, sm] = serverTime.split(':').map(Number);
  const curTime = `${String(sh).padStart(2,'0')}:${String(sm).padStart(2,'0')}`;

  const res = await (await fetch('https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec', {
    method: 'POST',
    body: JSON.stringify({
      employeeName: 'TEST_PROBE_SCHEMA',
      attendanceType: 'IN',
      date: getRes.serverDate,
      time: curTime,
      probeOnly: true
    })
  })).json();

  console.log('Success response structure:', JSON.stringify(res, null, 2));
};
inspectSuccess();
