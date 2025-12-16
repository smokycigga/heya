from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
import models, database
import os
import secrets

# Security Configuration - Load from environment
# IMPORTANT: Set SECRET_KEY in .env for production!
_default_dev_key = "dev-only-insecure-key-" + secrets.token_hex(16)
SECRET_KEY = os.getenv("SECRET_KEY", _default_dev_key)

# Warn if using default key
if SECRET_KEY == _default_dev_key:
    print("⚠️  WARNING: Using auto-generated SECRET_KEY. Set SECRET_KEY in .env for production!")
elif SECRET_KEY == "YOUR_SUPER_SECRET_KEY_CHANGE_THIS_IN_PROD":
    print("🚨 CRITICAL: Default SECRET_KEY detected! Generate a secure key with: python -c \"import secrets; print(secrets.token_hex(32))\"")

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))  # 24 hours default

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(database.get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            print("Auth Error: Token payload missing 'sub' (email)")
            raise credentials_exception
    except jwt.ExpiredSignatureError:
        print("Auth Error: Token has expired")
        raise credentials_exception
    except JWTError as e:
        print(f"Auth Error: JWT validation failed - {str(e)}")
        raise credentials_exception
        
    user = db.query(models.User).filter(models.User.email == email).first()
    if user is None:
        print(f"Auth Error: User with email {email} not found in DB")
        raise credentials_exception
    return user
