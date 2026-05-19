import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate } from 'k6/metrics';
import { htmlReport } from "./js/bundle.js"; 
import { textSummary } from "./js/k6-index.js";

// --- 自定义指标 ---
const businessFailureRate = new Rate('business_failure_rate');

export const options = {
    scenarios: {
        stepping_load: {
            executor: 'ramping-vus',
            startVUs: 0,
            stages: [
                { duration: '1m', target: 50 },  // 预热
                { duration: '2m', target: 100 }, // 寻找负载拐点
                { duration: '2m', target: 200 }, // 冲击高压
                { duration: '1m', target: 0 },   // 退坡
            ],
        },
    },
    thresholds: {
        'http_req_duration': ['p(95)<1000'], // 95% 请求 < 1s
    },
};

const BASE_URL = 'http://localhost:3000/api';

export default function () {
    const params = { headers: { 'Content-Type': 'application/json' } };
    let authToken, orderId;

    // --- 01. 登录 ---
    group('01_Login', function () {
        let res = http.post(`${BASE_URL}/login`, JSON.stringify({ user: `user_${__VU}` }), {
            ...params, tags: { name: 'API_Login' }
        });
        let success = check(res, { 'Login_OK': (r) => r.status === 200 });
        recordError(res, 'Login', success);
        if (success) authToken = res.json('token');
    });

    sleep(1);

    // --- 02. 获取产品 ---
    if (authToken) {
        group('02_Products', function () {
            let res = http.get(`${BASE_URL}/products`, {
                ...params, tags: { name: 'API_Products' }
            });
            let success = check(res, { 'Products_OK': (r) => r.status === 200 });
            recordError(res, 'Products', success);
        });

        sleep(1);

        // --- 03. 下单支付 ---
        group('03_Payment', function () {
            let res = http.post(`${BASE_URL}/orders/pay`, JSON.stringify({ id: 101 }), {
                ...params, tags: { name: 'API_Payment' }
            });
            let success = check(res, { 'Pay_OK': (r) => r.status === 200 });
            recordError(res, 'Payment', success);
        });
    }
}

// --- 辅助函数：记录错误到 stderr 并带上时间戳 ---
function recordError(res, label, isSuccess) {
    businessFailureRate.add(!isSuccess);
    if (!isSuccess) {
        const logEntry = JSON.stringify({
            time: new Date().toISOString(),
            api: label,
            status: res.status,
            vu: __VU,
            url: res.url,
            response: res.body
        });
        // 关键：输出到 stderr，供外部 Shell 命令捕获
        console.error(logEntry);
    }
}

// --- 汇总报告 ---
export function handleSummary(data) {
    const reportName = `Report_${new Date().getTime()}.html`;
    return {
        [reportName]: htmlReport(data),
        stdout: textSummary(data, { indent: " ", enableColors: true }),
    };
}