def test_auth(clients):
    for client,role,other in [(clients[0],'brand','creator'),(clients[1],'creator','brand')]:
        assert client.get('/api/auth/me').json()['role']==role
        assert client.get('/api/dashboard/'+other).status_code==403
        assert client.post('/api/auth/logout').status_code==200
        assert client.get('/api/auth/me').status_code==401
        assert client.post('/api/auth/login',json={'email':role+'@example.test','password':'[CREDENTIAL REDACTED]'}).status_code==200