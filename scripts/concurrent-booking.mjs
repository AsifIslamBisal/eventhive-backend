const baseUrl = process.env.BASE_URL ?? 'http://localhost:5000';
const token = process.env.ATTENDEE_TOKEN;
const eventId = Number(process.env.EVENT_ID);

if (!token || !Number.isInteger(eventId)) {
  console.error('Set ATTENDEE_TOKEN and EVENT_ID before running this script.');
  process.exit(1);
}

const payload = JSON.stringify({
  event_id: eventId,
  tickets_booked: 1,
});

async function book() {
  const response = await fetch(`${baseUrl}/api/v1/bookings`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${token}`,
    },
    body: payload,
  });

  return {
    status: response.status,
    body: await response.json(),
  };
}

const results = await Promise.all([book(), book()]);

console.log(JSON.stringify(results, null, 2));

const created = results.filter((result) => result.status === 201).length;
const rejected = results.filter((result) => result.status === 400).length;

console.log(`created=${created} rejected=${rejected}`);

if (created !== 1 || rejected !== 1) {
  console.error('Expected exactly one 201 and one 400 for a 1-seat event.');
  process.exitCode = 1;
}
