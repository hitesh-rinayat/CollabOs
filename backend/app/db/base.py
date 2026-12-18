import os
from datetime import datetime, timezone
from dotenv import load_dotenv
from sqlalchemy import JSON, Boolean, Column, DateTime, ForeignKey, Integer, String, UniqueConstraint, create_engine, event
from sqlalchemy.orm import DeclarativeBase, sessionmaker

load_dotenv()
def now(): return datetime.now(timezone.utc)
class Base(DeclarativeBase): pass
class Row(Base):
    __abstract__=True
    id=Column(Integer,primary_key=True)
    created_at=Column(DateTime(timezone=True),default=now)
    updated_at=Column(DateTime(timezone=True),default=now,onupdate=now)
    is_sample=Column(Boolean,default=False,nullable=False)
class User(Row):
    __tablename__='users'
    email=Column(String,unique=True,nullable=False); password_hash=Column(String,nullable=False); role=Column(String,nullable=False); full_name=Column(String,nullable=False); city=Column(String); state=Column(String); profile=Column(JSON,default=dict); generation=Column(Integer,default=0)
class Campaign(Row):
    __tablename__='campaigns'
    brand_id=Column(ForeignKey('users.id'),index=True,nullable=False); title=Column(String,nullable=False); status=Column(String,default='draft'); brief=Column(JSON,default=dict)
class Application(Row):
    __tablename__='campaign_applications'; __table_args__=(UniqueConstraint('campaign_id','creator_id'),)
    campaign_id=Column(ForeignKey('campaigns.id'),nullable=False); creator_id=Column(ForeignKey('users.id'),nullable=False); status=Column(String,default='applied'); terms=Column(JSON,default=dict)
class Room(Row):
    __tablename__='collaborations'
    application_id=Column(ForeignKey('campaign_applications.id'),unique=True,nullable=False); campaign_id=Column(ForeignKey('campaigns.id'),nullable=False); brand_id=Column(ForeignKey('users.id'),nullable=False); creator_id=Column(ForeignKey('users.id'),nullable=False); status=Column(String,default='accepted'); terms=Column(JSON,default=dict); revision=Column(Integer,nullable=False,default=1)
    __mapper_args__={'version_id_col':revision}
class Entry(Row):
    __tablename__='workspace_entries'
    room_id=Column(ForeignKey('collaborations.id'),index=True); application_id=Column(ForeignKey('campaign_applications.id'),index=True); actor_id=Column(ForeignKey('users.id'),nullable=False); kind=Column(String,index=True,nullable=False); data=Column(JSON,default=dict)
class Notice(Row):
    __tablename__='notifications'
    user_id=Column(ForeignKey('users.id'),index=True); title=Column(String); link=Column(String); is_read=Column(Boolean,default=False)
class Saved(Row):
    __tablename__='saved'; __table_args__=(UniqueConstraint('user_id','kind','target_id'),)
    user_id=Column(ForeignKey('users.id')); kind=Column(String); target_id=Column(Integer)
class Invite(Row):
    __tablename__='invitations'
    campaign_id=Column(ForeignKey('campaigns.id')); creator_id=Column(ForeignKey('users.id')); message=Column(String); amount=Column(Integer); status=Column(String,default='pending')
engine=create_engine(os.getenv('DATABASE_URL','sqlite:///./collabos.db'))
if engine.dialect.name=='sqlite':
    @event.listens_for(engine,'connect')
    def fk(conn,_): conn.execute('PRAGMA foreign_keys=ON')
Session=sessionmaker(engine,expire_on_commit=False)
def db():
    with Session() as s: yield s
def obj(row):
    return {c.name:getattr(row,c.name) for c in row.__table__.columns if c.name not in ('password_hash','generation')}