const testBoundaries = async () => {
  const getRes = await (await fetch('https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec')).json();
  const serverTime = getRes.serverTime;
  const [sh, sm, ss] = serverTime.split(':').map(Number);
  const serverTotalSec = sh * 3600 + sm * 60 + ss;
  console.log('Server time is:', serverTime, 'Total seconds:', serverTotalSec);

  // We want to test what `time` values (in HH:mm format) succeed vs fail.
  // Let's test offsets from server minute:
  // Offset -3 min, -2 min, -1 min, 0 min, +1 min, +2 min
  for (let offset = -3; offset <= 3; offset++) {
    let totMin = sh * 60 + sm + offset;
    let h = Math.floor(totMin / 60) % 24;
    let m = totMin % 60;
    let timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    let diffSec = (h * 3600 + m * 60) - serverTotalSec;

    const res = await (await fetch('https://script.google.com/macros/s/AKfycbzcp7A4I_d5VoqDykSERajEmwq5yYiMeVe3WlXmcGCc8EEdhR1u9gW-BMSWbaNxRLuJ/exec', {
      method: 'POST',
      body: JSON.stringify({
        employeeName: 'TEST_PROBE_BOUNDARY',
        attendanceType: 'IN',
        date: getRes.serverDate,
        time: timeStr,
        probeOnly: true
      })
    })).json();

    console.log(`Offset ${offset} min (${timeStr}): diffSec=${diffSec} => success=${res.success}, code=${res.code}`);
  }
};
testBoundaries();
