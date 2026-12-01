const testApi = async () => {
  const getRes = await (await fetch('https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec')).json();
  console.log('Server response on GET:', getRes);
  const serverTime = getRes.serverTime; // e.g. "12:08:15"
  const [sh, sm, ss] = serverTime.split(':').map(Number);
  
  // Test current minute
  const curMin = `${String(sh).padStart(2,'0')}:${String(sm).padStart(2,'0')}`;
  
  // Test 1 min before
  let m1 = sm - 1;
  let h1 = sh;
  if (m1 < 0) { m1 += 60; h1--; }
  const minus1Min = `${String(h1).padStart(2,'0')}:${String(m1).padStart(2,'0')}`;

  // Test 2 mins before
  let m2 = sm - 2;
  let h2 = sh;
  if (m2 < 0) { m2 += 60; h2--; }
  const minus2Min = `${String(h2).padStart(2,'0')}:${String(m2).padStart(2,'0')}`;

  console.log('Testing minus2Min:', minus2Min);
  const res2 = await (await fetch('https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec', {
    method: 'POST',
    body: JSON.stringify({
      employeeName: 'TEST_NON_EXISTENT_PROBE',
      attendanceType: 'IN',
      time: minus2Min,
      date: getRes.serverDate,
      probeOnly: true
    })
  })).text();
  console.log('Response for minus 2 mins (' + minus2Min + '):', res2);

  console.log('Testing minus1Min:', minus1Min);
  const res1 = await (await fetch('https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec', {
    method: 'POST',
    body: JSON.stringify({
      employeeName: 'TEST_NON_EXISTENT_PROBE',
      attendanceType: 'IN',
      time: minus1Min,
      date: getRes.serverDate,
      probeOnly: true
    })
  })).text();
  console.log('Response for minus 1 min (' + minus1Min + '):', res1);

  console.log('Testing curMin:', curMin);
  const res0 = await (await fetch('https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec', {
    method: 'POST',
    body: JSON.stringify({
      employeeName: 'TEST_NON_EXISTENT_PROBE',
      attendanceType: 'IN',
      time: curMin,
      date: getRes.serverDate,
      probeOnly: true
    })
  })).text();
  console.log('Response for curMin (' + curMin + '):', res0);
};

testApi();
