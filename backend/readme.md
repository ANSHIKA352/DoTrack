// first we made a brain using express (node.js tool) 
2. we used mongoDB for storing data.... on top of that we used mongoose 
3. project use JWT(JSON Web Token) and bycrypt for secure authentication 
- Passwords are securely hashed using **bcrypt** before being stored in MongoDB.
- During login, bcrypt verifies the entered password against the stored hash.
- Upon successful authentication, the server generates a **JWT token**.
4. middleware for protected routes
