const mongoose = require('mongoose');
require('dotenv').config();

// 접속 정보는 .env 파일에서 읽는다 (.env.example 참고)
const {MONGO_URL} = process.env;
const connect = ()=>{
    mongoose.connect(
        MONGO_URL
        , {dbName : 'Agario-Test', }
        , (error)=>{
            if(error){
                console.log('몽고디비 연결 에러', error);
            } else {
                console.log('몽고디비 연결 성공');
            }
        }
    );
};

mongoose.connection.on('error', (error)=>{
    console.error('몽고디비 에러');
});

mongoose.connection.on('disconnected', ()=>{
    console.log('몽고 디비 disconnected. 재연결 try');
    connect();
});

module.exports = connect;