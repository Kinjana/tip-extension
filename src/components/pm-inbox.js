// The PM list is virtualized. Only follow appends after a row already known.
// Existing, prepended and replacement rows are history, never catch-up work.
export function pmInbox({read, deliver, blocked, busy, report, now = Date.now}) {
  const seen = new WeakSet();
  const queue = [];
  const texts = new WeakMap(); // message text of each row, kept because a removed row can't be read
  let last = [], readyAt = Infinity;
  function remember(row) {
    const value = texts.get(row) || read(row);
    if (value) texts.set(row, value);
  }
  function reset(rows) {
    queue.length = 0;
    rows.forEach(row => { seen.add(row); remember(row); });
    last = rows.slice();
    readyAt = now() + 1800;
  }
  function scan(rows, atBottom = true) {
    const time = now();
    const anchor = rows.findLastIndex(row => seen.has(row));
    const known = last.indexOf(rows[anchor]);
    // A "typing…" row or the user's own message may vanish or be redrawn at the end. But if a received
    // message vanished there, the new rows may be redrawn copies of it: treat them as history.
    const lost = known < 0 || last.slice(known + 1).some(row => texts.has(row));
    if (!atBottom || (rows.length && lost)) {
      reset(rows);
      report('PM history changed · waiting for live messages');
      return;
    }
    const fresh = rows.slice(anchor + 1);
    rows.forEach(row => { seen.add(row); remember(row); });
    last = rows.slice();
    if (time < readyAt || blocked()) {
      queue.length = 0;
      if (fresh.length && time < readyAt) readyAt = time + 1800;
      return;
    }
    for (const row of fresh) {
      if (queue.length >= 10) { report('PM backlog full · message skipped'); continue; }
      const value = read(row);
      if (value !== false) queue.push({row, at:time, value, since:time});
    }
  }
  function drain() {
    if (blocked()) { queue.length = 0; return; }
    while (queue.length) {
      const item = queue[0], age = now() - item.at;
      const value = read(item.row);
      if (value === false || age > 5000 || (age > 1500 && !item.value)) {
        queue.shift();
        if (item.value) report('PM expired · nothing sent'); // Rows without text are usually the user's own.
        continue;
      }
      if (!value) {
        if (item.value) { queue.shift(); continue; }
        return;
      }
      if (!item.value) { texts.set(item.row, value); item.value = value; item.since = now(); return; }
      if (value !== item.value) { queue.shift(); report('PM changed · nothing sent'); continue; }
      if (busy() || now() - item.since < 100) return;
      queue.shift();
      deliver(item.row);
      if (blocked()) { queue.length = 0; return; }
    }
  }
  return {reset,scan,drain,pending:()=>queue.length>0,ready:()=>now() >= readyAt,clear:()=>{queue.length = 0;}};
}
