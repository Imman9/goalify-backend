const ADMIN_PASSWORD = '12822Esir@#'; // In a real app, use process.env.ADMIN_PASSWORD

const adminAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  
  if (!authHeader || authHeader !== `Bearer ${ADMIN_PASSWORD}`) {
    return res.status(401).json({ 
      success: false, 
      error: 'Unauthorized: Access is denied' 
    });
  }
  
  next();
};

module.exports = { adminAuth };
