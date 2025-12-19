// Test OAuth sync
const testSync = async () => {
  const res = await fetch('http://localhost:5000/api/users/google-sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      name: 'Test User',
      email: 'test@example.com',
      googleId: '12345'
    })
  });
  const data = await res.json();
  console.log('Response:', data);
  console.log('Set-Cookie:', res.headers.get('set-cookie'));
};
testSync();
