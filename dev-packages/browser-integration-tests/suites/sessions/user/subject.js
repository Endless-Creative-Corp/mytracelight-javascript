document.getElementById('set-user').addEventListener('click', () => {
  MyTraceLight.setUser({
    id: '1337',
    email: 'user@name.com',
    username: 'user1337',
  });
});
