import os,re,secrets,time
from collections import defaultdict,deque
from datetime import timedelta
import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import FastAPI,APIRouter,Depends,HTTPException,Request,Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm.exc import StaleDataError
from typing import Literal
from pydantic import BaseModel,Field,ConfigDict,field_validator
from .db.base import *

app=FastAPI(title='CollabOS AI'); api=APIRouter(prefix='/api'); origins=os.getenv('CORS_ORIGINS','http://localhost:5173').split(','); app.add_middleware(CORSMiddleware,allow_origins=origins,allow_credentials=True,allow_methods=['GET','POST','PUT','DELETE'],allow_headers=['Content-Type'])
secret=os.getenv('SECRET_KEY') or secrets.token_urlsafe(48); ph=PasswordHasher(); attempts=defaultdict(deque)
def fail(n,msg): raise HTTPException(n,msg)
def err(n,msg): return JSONResponse({'error':{'code':{409:'CONFLICT',403:'FORBIDDEN',401:'UNAUTHENTICATED',422:'VALIDATION'}.get(n,'ERROR'),'message':msg,'fields':{}}},status_code=n)
@app.exception_handler(HTTPException)
async def http_error(_,e): return err(e.status_code,e.detail)
@app.exception_handler(RequestValidationError)
async def validation(_,e): return err(422,'; '.join(str(x['loc'][-1])+': '+x['msg'] for x in e.errors()))
@app.exception_handler(IntegrityError)
@app.exception_handler(StaleDataError)
async def conflict(_,e): return err(409,'Record already exists or changed. Refresh and try again.')
@app.middleware('http')
async def csrf(req,call):
    if req.method not in ('GET','HEAD','OPTIONS') and req.headers.get('origin') and req.headers['origin'] not in origins: return err(403,'Origin not allowed')
    return await call(req)
def require(s,cls,i):
    r=s.get(cls,i)
    if not r: fail(404,'Record not found')
    return r
def active(req:Request,s=Depends(db)):
    try:
        t=jwt.decode(req.cookies.get('session',''),secret,algorithms=['HS256']); u=s.get(User,int(t['sub'])); assert u and u.generation==t['v']; return u
    except (jwt.PyJWTError,AssertionError,ValueError): fail(401,'Sign in to continue')
def role(u,r):
    if u.role!=r: fail(403,'This action is for '+r+' accounts')
def limit(req,key,n):
    q=attempts[(req.client.host,key)]; t=time.monotonic()
    while q and q[0]<t-60: q.popleft()
    if len(q)>=n: fail(429,'Too many attempts. Try again in a minute.')
    q.append(t)
def session(u,res): res.set_cookie('session',jwt.encode({'sub':str(u.id),'v':u.generation,'exp':now()+timedelta(hours=12)},secret,algorithm='HS256'),httponly=True,samesite='lax',secure=os.getenv('APP_ENV')=='production',max_age=43200)
class Input(BaseModel): model_config=ConfigDict(extra='forbid',str_strip_whitespace=True,allow_inf_nan=False)
class Login(Input):
    email:str=Field(max_length=254,pattern=r'^[^\s@]+@[^\s@]+\.[^\s@]+$'); password:str=Field(min_length=1,max_length=128)
class Signup(Login):
    role:Literal['brand','creator']; full_name:str=Field(min_length=2,max_length=100); city:str=Field(min_length=1,max_length=100); state:str=Field(min_length=1,max_length=100); profile:dict[str,str|int|float]=Field(default_factory=dict,max_length=32)
    @field_validator('password')
    @classmethod
    def strong(cls,v):
        if len(v)<8 or not re.search(r'[A-Za-z]',v) or not re.search(r'\d',v): raise ValueError('Use at least 8 characters with a letter and a number')
        return v
@api.post('/auth/register')
def register(x:Signup,res:Response,s=Depends(db)):
    u=User(**x.model_dump(exclude={'password','email'}),email=x.email.lower(),password_hash=ph.hash(x.password)); s.add(u); s.commit(); session(u,res); return obj(u)
@api.post('/auth/login')
def login(x:Login,res:Response,req:Request,s=Depends(db)):
    limit(req,'login',30); u=s.query(User).filter_by(email=x.email.lower()).first()
    try:
        if not u or not ph.verify(u.password_hash,x.password): fail(401,'Invalid email or password')
    except VerificationError: fail(401,'Invalid email or password')
    session(u,res); return obj(u)
@api.get('/auth/me')
def me(u=Depends(active)): return obj(u)
@api.post('/auth/logout')
def logout(res:Response,u=Depends(active),s=Depends(db)): u.generation+=1; s.commit(); res.delete_cookie('session'); return {'ok':True}
@api.get('/health')
def health(): return {'status':'ok','demo_accounts':os.getenv('ENABLE_DEMO_ACCOUNTS','true').lower()=='true'}
@api.get('/dashboard/{kind}')
def dashboard(kind:str,u=Depends(active),s=Depends(db)):
    role(u,kind); rooms=s.query(Room).filter_by(**{kind+'_id':u.id}); cs=s.query(Campaign).filter_by(brand_id=u.id); apps=s.query(Application); apps=apps.filter(Application.campaign_id.in_([c.id for c in cs])) if kind=='brand' else apps.filter_by(creator_id=u.id)
    return {'Campaigns':cs.count() if kind=='brand' else s.query(Campaign).filter_by(status='published').count(),'Applications':apps.count(),'Collaborations':rooms.count(),'Pending approvals':rooms.filter_by(status='submitted').count(),'Completed':rooms.filter_by(status='completed').count()}
app.include_router(api)