// Let's test various parameters that Google Apps Script might accept:
const probe = async () => {
  const getRes = await (await fetch('https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec')).json();
  const serverTime = getRes.serverTime;
  const [sh, sm, ss] = serverTime.split(':').map(Number);
  console.log('Server time is:', serverTime);
  
  let m2 = sm - 2;
  let h2 = sh;
  if (m2 < 0) { m2 += 60; h2--; }
  const minus2Min = `${String(h2).padStart(2,'0')}:${String(m2).padStart(2,'0')}`;
  
  // Test if sending clientServerTime, or force, or skipTimeValidation works
  const variations = [
    { name: 'normal minus2', data: { time: minus2Min } },
    { name: 'with serverTime', data: { time: minus2Min, serverTime: getRes.serverTime } },
    { name: 'with overrideTime', data: { time: minus2Min, overrideTime: true } },
    { name: 'with bypassTime', data: { time: minus2Min, bypassTime: true } },
    { name: 'with clientTime', data: { time: minus2Min, clientTime: minus2Min } },
  ];

  for (const v of variations) {
    const res = await (await fetch('https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec', {
      method: 'POST',
      body: JSON.stringify({
        employeeName: 'TEST_PROBE',
        attendanceType: 'IN',
        date: getRes.serverDate,
        probeOnly: true,
        ...v.data
      })
    })).json();
    console.log(v.name, '=> success:', res.success, res.message, res.code, res.differenceSeconds);
  }
};
probe();
