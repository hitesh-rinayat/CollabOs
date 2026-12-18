import os,tempfile
from pathlib import Path
tmp=tempfile.TemporaryDirectory(ignore_cleanup_errors=True); os.environ['DATABASE_URL']='sqlite:///'+(Path(tmp.name)/'qa.db').as_posix()
import pytest
from fastapi.testclient import TestClient
from app.main import app,Base,engine
@pytest.fixture
def clients():
    Base.metadata.drop_all(engine);Base.metadata.create_all(engine)
    b,c=TestClient(app),TestClient(app)
    for client,role in [(b,'brand'),(c,'creator')]:
        r=client.post('/api/auth/register',json=dict(email=role+'@example.test',password='[CREDENTIAL REDACTED]',role=role,full_name='Test '+role,city='Pune',state='Maharashtra'));assert r.status_code==200,r.text
    return b,c