const testRetryFlow = async () => {
  const getRes = await (await fetch('https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec')).json();
  const serverTime = getRes.serverTime;
  const [sh, sm, ss] = serverTime.split(':').map(Number);
  
  // 2 minutes earlier:
  let m2 = sm - 2;
  let h2 = sh;
  if (m2 < 0) { m2 += 60; h2--; }
  const minus2Min = `${String(h2).padStart(2,'0')}:${String(m2).padStart(2,'0')}`;

  console.log(`Simulating submission of ${minus2Min} when server is ${serverTime}...`);
  
  const payload = {
    employeeName: 'TEST_RETRY_PROBE',
    attendanceType: 'IN',
    date: getRes.serverDate,
    time: minus2Min,
    probeOnly: true
  };

  const resp = await fetch('https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  let result = await resp.json();
  console.log('First attempt result:', result.success, result.code, result.differenceSeconds);

  if (
    (!result || result.success !== true || result.status !== "success") &&
    result &&
    result.code === "INVALID_IN_TIME" &&
    result.differenceSeconds !== undefined &&
    result.differenceSeconds >= -180 &&
    result.differenceSeconds < -120
  ) {
    let m1 = sm - 1;
    let h1 = sh;
    if (m1 < 0) { m1 += 60; h1--; }
    const safeFallbackTime = `${String(h1).padStart(2,'0')}:${String(m1).padStart(2,'0')}`;
    console.log(`Auto-fallback triggered! Retrying with: ${safeFallbackTime}`);

    const retryResp = await fetch('https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        time: safeFallbackTime
      })
    });
    result = await retryResp.json();
    console.log('Retry result:', result.success, result.message, result.selectedTime);
  }

  console.log('Final Outcome Success?', result.success === true);
};

testRetryFlow();
