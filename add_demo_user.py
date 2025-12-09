from passlib.context import CryptContext
import sqlite3

pwd = CryptContext(schemes=['bcrypt'], deprecated='auto')
hashed = pwd.hash('demo1234')

conn = sqlite3.connect(r'c:\Users\ADMIN\Downloads\e-2-pi-3-main\test.db')
c = conn.cursor()
c.execute('DELETE FROM users WHERE email = ?', ('demo@bodh.ai',))
c.execute('INSERT INTO users (email, hashed_password, full_name) VALUES (?, ?, ?)', 
          ('demo@bodh.ai', hashed, 'Demo User'))
conn.commit()
print('Created demo user:')
print('  Email: demo@bodh.ai')
print('  Password: demo1234')
conn.close()
