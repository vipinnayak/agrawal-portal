const testApi = async () => {
  const getRes = await (await fetch('https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec')).json();
  console.log('Server time:', getRes.serverTime);
  const [sh, sm, ss] = getRes.serverTime.split(':').map(Number);
  
  // 2 minutes earlier:
  let m2 = sm - 2;
  let h2 = sh;
  if (m2 < 0) { m2 += 60; h2--; }
  const minus2Min = `${String(h2).padStart(2,'0')}:${String(m2).padStart(2,'0')}`;

  // Test 1: Send HH:MM:SS matching server seconds
  const withSecs = `${minus2Min}:${String(ss).padStart(2,'0')}`;
  console.log('Testing withSecs:', withSecs);
  const resWithSecs = await (await fetch('https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec', {
    method: 'POST',
    body: JSON.stringify({
      employeeName: 'TEST_NON_EXISTENT_PROBE',
      attendanceType: 'IN',
      time: withSecs,
      date: getRes.serverDate,
      probeOnly: true
    })
  })).text();
  console.log('Result withSecs:', resWithSecs);

  // Test 2: What parameters does the backend accept?
  // Is there a bypass, or does it take serverTime, clientTime, currentTime?
  // Let's test what fields the backend looks at.
};

testApi();
