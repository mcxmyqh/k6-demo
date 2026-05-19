const express = require('express');
const app = express();
const PORT = 3000;

app.use(express.json());

// 模拟延迟函数，增加压测真实感
const simulateDelay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// 1. 登录
app.post('/api/login', async (req, res) => {
    await simulateDelay(10);
    res.status(200).json({ token: 'mock-token' });
});

// 2. 获取产品列表
app.get('/api/products', async (req, res) => {
    await simulateDelay(20);
    res.status(200).json([{ id: 101, name: 'AWS Guide' }, { id: 102, name: 'K6 Guide' }]);
});

// 3. 加入购物车
app.post('/api/cart/add', async (req, res) => {
    await simulateDelay(15);
    res.status(201).json({ success: true });
});

// 4. 提交订单
app.post('/api/orders/checkout', async (req, res) => {
    await simulateDelay(30);
    res.status(201).json({ orderId: 'ORD-' + Math.random().toString(36).substr(2, 5).toUpperCase() });
});

// 5. 付款
app.post('/api/orders/pay', async (req, res) => {
    await simulateDelay(50);
    res.status(200).json({ status: 'paid' });
});

app.listen(PORT, () => {
    console.log(`服务启动: http://localhost:${PORT}`);
});