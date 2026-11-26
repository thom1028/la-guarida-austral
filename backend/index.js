const express = require('express');
const cors = require('cors');
require('dotenv').config();

const db = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');

const app = express();


app.use(cors()); 
app.use(express.json()); 

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);


app.get('/', (req, res) => {
  res.send('API Guarida Austral activa y escuchando');
});


db.query('SELECT NOW()')
  .then(res => console.log(' PostgreSQL Conectado:', res.rows[0].now))
  .catch(err => console.log(' Esperando conexión con PostgreSQL... (servidor listo)'));


const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(` Servidor corriendo en el puerto ${PORT}`);
});

const protectedRoutes = require('./routes/protectedRoutes');
app.use('/api/protected', protectedRoutes);

const orderRoutes = require('./routes/orderRoutes');
app.use('/api/orders', orderRoutes);

const purchaseRoutes = require('./routes/purchaseRoutes');
app.use('/api/purchases', purchaseRoutes);


const providerRoutes = require('./routes/providerRoutes');
app.use('/api/providers', providerRoutes);


const employeeRoutes = require('./routes/employeeRoutes');
app.use('/api/users', employeeRoutes);


const salesRoutes = require('./routes/salesRoutes');
app.use('/api/sales', salesRoutes);

const paymentRoutes = require('./routes/paymentRoutes');
app.use('/api/payments', paymentRoutes);


const recommendationRoutes = require('./routes/recommendationRoutes');
app.use('/api/recommendations', recommendationRoutes);

const catalogRoutes = require('./routes/catalogRoutes');
app.use('/api/catalog', catalogRoutes);

const clientAuthRoutes = require('./routes/clientAuthRoutes');

app.use('/api/clients', clientAuthRoutes);


const steamRoutes = require('./routes/steamRoutes');
app.use('/api/steam', steamRoutes);