``` shell
# to server folder
echo "v24.15.0" > .nvmrc
nvm use
npm init -y
npm install express

# 启动服务
cd server && sh start.sh

# 执行k6
cd js && k6 run load-test.js
```
