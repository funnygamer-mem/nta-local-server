/**
 * ============================================================================
 *  LOCAL_SERVER - Game "Chim Van Mau / 九萬畝" (Cocos Creator JSB + mqant)
 *
 *  v2.7 - FIX TOAN BO CO CHE NOI THANH, FALLEN CAPITAL, AVATAR & 59 TUONG:
 *    [H1] Khong bao gio bat bang "Fallen Capital": luon dam bao Thanh Chinh co
 *         san Dai Dien (2001 tai 2,5) & Tuong Dien (2015 tai 5,4) trong DB.
 *    [H2] Xep toa do cong trinh chuan bang buildBase (luoi 1..5 x 1..5):
 *         khong con chong de tai (0,0), tu don & xep lai nha cu trong DB,
 *         ho tro keo tha di chuyen cong trinh (game/HD_MoveAreaBuild).
 *    [H3] Sua avatar trang xoa & loi "File (1) doesn't exist!": dung chuan
 *         headIcon = 'head_icon_free_001'.
 *    [H4] Mo khoa du 59/59 Tuong (UserInfo.portrayals tu portrayalBase APK)
 *         va bo sung handler cho cac route [UNKNOWN] (HD_GetSelectArmys, ...).
 *
 *  Chay thuong : node local_server.js
 *  Debug delay : UNKNOWN_DELAY=1500 node local_server.js
 *  API         : http://127.0.0.1:3653/mod/...
 * ============================================================================
 */
'use strict';

const net = require('net');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// ============================== CONFIG ==============================
const PORT = Number(process.env.PORT || 3653);
const DB_PATH = path.join(__dirname, 'guest_db.json');
const LOG_PATH = path.join(__dirname, 'net_log.txt');
const DEBUG = process.env.DEBUG !== '0';

const UNKNOWN_DELAY = Math.max(0, Number(process.env.UNKNOWN_DELAY || 0) || 0);

const MAX_RES = 999999999;          // < 2^31-1, an toan cho int32
const HEAD_ICON = 'head_icon_free_001';
const HEAD_FRAME = 1001;            // APK chi co head_box_1001..1009
const UNLOCK_PAWNS = [101, 102, 103, 104, 105, 106, 107, 108, 109, 110];

// Toan bo 59 ID tuong tu portrayalBase trong APK
const ALL_PORTRAYAL_IDS = [
    310101, 310102, 310103, 310201, 310202, 310301, 310302, 310303, 310401, 310402,
    310501, 310502, 310503, 310601, 310602, 310603, 320101, 320102, 320103, 320201,
    320202, 320203, 320301, 320302, 320401, 320402, 320501, 320502, 320601, 320602,
    330101, 330102, 330201, 330202, 330203, 330301, 330302, 330401, 330402, 330403,
    330404, 330501, 330502, 330601, 330602, 340101, 340102, 340201, 340202, 340203,
    340301, 340302, 340401, 340402, 340403, 340501, 340502, 340601, 340602
];

// Doc truc tiep portrayalBase & portrayalSkill tu APK de roll dung chi so/skill/thao luoc
const PORTRAYAL_BASE = {"310101":{"hp":"100|100|130|130|160|160|190|200","attack":"8|8|10|10|12|12|14|16","skill":1,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|30101|30102|30103|40101|40102|40103|40104|40105|40106|50001"},"310102":{"hp":"150|150|180|180|210|210|240|250","attack":"8|8|10|10|12|12|14|16","skill":2,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|30101|30102|30103|40101|40102|40103|40104|40105|40106|50002"},"310103":{"hp":"100|100|130|130|160|160|190|200","attack":"8|8|10|10|12|12|14|16","skill":54,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|30101|30102|30103|40101|40102|40103|40104|40105|40106|50030"},"310201":{"hp":"100|100|130|130|160|160|190|200","attack":"8|8|11|11|13|13|16|17","skill":3,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|30201|30202|40101|40102|40103|40104|40105|40106|50007"},"310202":{"hp":"100|100|130|130|160|160|190|200","attack":"8|8|10|10|12|12|14|16","skill":4,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|30201|30202|40101|40102|40103|40104|40105|40106|50022"},"310301":{"hp":"100|100|130|130|160|160|190|200","attack":"8|8|10|10|12|12|13|14","skill":5,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|30301|30302|40101|40102|40103|40104|40105|40106|50003"},"310302":{"hp":"100|100|130|130|160|160|190|200","attack":"8|8|10|10|12|12|13|14","skill":6,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|30301|30302|40101|40102|40103|40104|40105|40106|50039"},"310303":{"hp":"100|100|130|130|160|160|190|200","attack":"8|8|10|10|12|12|13|14","skill":56,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|30301|30302|40101|40102|40103|40104|40105|40106|50033"},"310401":{"hp":"100|100|130|130|160|160|190|200","attack":"8|8|12|12|15|15|19|20","skill":7,"strategy":"10001|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|30401|30402|40101|40104|40105|40106|50004"},"310402":{"hp":"100|100|130|130|160|160|190|200","attack":"8|8|11|11|14|14|17|18","skill":8,"strategy":"10001|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|30401|30402|40101|40104|40105|40106|50040"},"310501":{"hp":"125|125|155|155|185|185|215|225","attack":"8|8|10|10|12|12|13|14","skill":10,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|33101|33102|33103|40101|40102|40103|40104|40105|40106|50005"},"310502":{"hp":"125|125|155|155|185|185|215|225","attack":"8|8|10|10|12|12|13|14","skill":47,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|33101|33102|33103|40101|40102|40103|40104|40105|40106|50019"},"310503":{"hp":"125|125|155|155|185|185|215|225","attack":"8|8|10|10|12|12|13|14","skill":57,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|33101|33102|33103|40101|40102|40103|40104|40105|40106|50032"},"310601":{"hp":"100|100|130|130|160|160|190|200","attack":"8|8|10|10|12|12|14|16","skill":11,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|30501|30502|30503|40101|40102|40103|40104|40105|40106|50008"},"310602":{"hp":"125|125|155|155|185|185|215|225","attack":"8|8|10|10|12|12|13|14","skill":12,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|30501|30502|30503|40101|40102|40103|40104|40105|40106|50018"},"310603":{"hp":"100|100|130|130|160|160|190|200","attack":"8|8|10|10|12|12|14|16","skill":48,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|30501|30502|30503|40101|40102|40103|40104|40105|40106|50021"},"320101":{"hp":"250|250|325|325|400|400|475|500","attack":"2|2|3|3|4|4|5|5","skill":13,"strategy":"10001|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|30601|30602|40201|40202|40203|40204|40205|40206|40207|50006"},"320102":{"hp":"250|250|325|325|400|400|475|500","attack":"2|2|3|3|4|4|5|5","skill":14,"strategy":"10001|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|30601|30602|40201|40202|40203|40204|40205|40206|40207|50023"},"320103":{"hp":"250|250|325|325|400|400|475|500","attack":"2|2|3|3|4|4|5|5","skill":15,"strategy":"10001|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|30601|30602|40201|40202|40203|40204|40205|40206|40207|50056"},"320201":{"hp":"300|300|390|390|480|480|570|600","attack":"1|1|2|2|3|3|4|4","skill":16,"strategy":"10001|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|30701|30702|40201|40202|40203|40204|40205|40206|40207|50041"},"320202":{"hp":"300|300|390|390|480|480|570|600","attack":"1|1|2|2|3|3|4|4","skill":17,"strategy":"10001|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|30701|30702|40201|40202|40203|40204|40205|40206|40207|50042"},"320203":{"hp":"300|300|390|390|480|480|570|600","attack":"1|1|2|2|3|3|4|4","skill":58,"strategy":"10001|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|30701|30702|40201|40202|40203|40204|40205|40206|40207|50043"},"320301":{"hp":"150|150|210|210|270|270|330|350","attack":"8|8|10|10|12|12|13|14","skill":18,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|30801|30802|40201|40202|40203|40204|40205|40206|40207|50020"},"320302":{"hp":"150|150|210|210|270|270|330|350","attack":"8|8|10|10|12|12|13|14","skill":19,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|30801|30802|40201|40202|40203|40204|40205|40206|40207|50026"},"320401":{"hp":"200|200|260|260|320|320|380|400","attack":"4|4|5|5|6|6|7|8","skill":20,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|30901|30902|40201|40202|40203|40204|40205|40206|40207|50009"},"320402":{"hp":"200|200|260|260|320|320|380|400","attack":"4|4|5|5|6|6|7|8","skill":21,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|30901|30902|40201|40202|40203|40204|40205|40206|40207|50013"},"320501":{"hp":"150|150|210|210|270|270|330|350","attack":"4|4|5|5|6|6|7|8","skill":22,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|32101|32102|40201|40202|40203|40204|40205|40206|40207|50010"},"320502":{"hp":"150|150|210|210|270|270|330|350","attack":"4|4|5|5|6|6|7|8","skill":51,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|32101|32102|40201|40202|40203|40204|40205|40206|40207|50028"},"320601":{"hp":"150|150|210|210|270|270|330|350","attack":"8|8|10|10|12|12|14|16","skill":53,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|34001|34002|34003|40201|40202|40203|40204|40205|40206|40207|50029"},"320602":{"hp":"150|150|210|210|270|270|330|350","attack":"8|8|10|10|12|12|14|16","skill":60,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|34001|34002|34003|40201|40202|40203|40204|40205|40206|40207|50057"},"330101":{"hp":"50|50|65|65|80|80|95|100","attack":"4|4|6|6|8|8|10|12","skill":23,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31001|31002|40301|40302|40303|40304|40305|40306|50011"},"330102":{"hp":"50|50|65|65|80|80|95|100","attack":"4|4|6|6|8|8|10|12","skill":24,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31001|31002|40301|40302|40303|40304|40305|40306|50046"},"330201":{"hp":"50|50|65|65|80|80|95|100","attack":"4|4|6|6|8|8|9|10","skill":25,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31101|31102|40301|40302|40303|40304|40305|40306|50012"},"330202":{"hp":"50|50|65|65|80|80|95|100","attack":"4|4|6|6|8|8|9|10","skill":26,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31101|31102|40301|40302|40303|40304|40305|40306|50027"},"330203":{"hp":"50|50|65|65|80|80|95|100","attack":"4|4|6|6|8|8|9|10","skill":59,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31101|31102|40301|40302|40303|40304|40305|40306|50055"},"330301":{"hp":"50|50|65|65|80|80|95|100","attack":"4|4|6|6|8|8|9|10","skill":28,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31201|31202|31203|31204|40301|40302|40303|40304|40305|40306|50044"},"330302":{"hp":"50|50|65|65|80|80|95|100","attack":"4|4|6|6|8|8|9|10","skill":29,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31201|31202|31203|31204|40301|40302|40303|40304|40305|40306|50045"},"330401":{"hp":"50|50|65|65|80|80|95|100","attack":"4|4|6|6|8|8|9|10","skill":31,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31301|31302|31303|40301|40302|40303|40304|40305|40306|50034"},"330402":{"hp":"50|50|65|65|80|80|95|100","attack":"4|4|6|6|8|8|9|10","skill":32,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31301|31302|31303|40301|40302|40303|40304|40305|40306|50014"},"330403":{"hp":"50|50|65|65|80|80|95|100","attack":"4|4|6|6|8|8|9|10","skill":55,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31301|31302|31303|40301|40302|40303|40304|40305|40306|50031"},"330404":{"hp":"50|50|65|65|80|80|95|100","attack":"4|4|6|6|8|8|9|10","skill":61,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31301|31302|31303|40301|40302|40303|40304|40305|40306|50058"},"330501":{"hp":"50|50|65|65|80|80|95|100","attack":"4|4|6|6|8|8|10|12","skill":33,"strategy":"10001|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31401|31402|40301|40302|40305|40306|50015"},"330502":{"hp":"50|50|65|65|80|80|95|100","attack":"4|4|6|6|8|8|9|10","skill":34,"strategy":"10001|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31401|31402|40301|40302|40305|40306|50035"},"330601":{"hp":"50|50|65|65|80|80|95|100","attack":"4|4|6|6|8|8|9|10","skill":49,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|33001|33002|40301|40302|40303|40304|40305|40306|50036"},"330602":{"hp":"50|50|65|65|80|80|95|100","attack":"4|4|6|6|8|8|9|10","skill":62,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|33001|33002|40301|40302|40303|40304|40305|40306|50059"},"340101":{"hp":"100|100|130|130|160|160|190|200","attack":"8|8|11|11|13|13|16|17","skill":35,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31501|31502|40401|40402|40403|40404|40405|40406|40407|50016"},"340102":{"hp":"100|100|130|130|160|160|190|200","attack":"8|8|11|11|13|13|16|17","skill":36,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31501|31502|40401|40402|40403|40404|40405|40406|40407|50017"},"340201":{"hp":"150|150|195|195|240|240|285|300","attack":"8|8|10|10|12|12|14|16","skill":37,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31601|31602|40401|40402|40403|40404|40405|40406|40407|50037"},"340202":{"hp":"150|150|195|195|240|240|285|300","attack":"8|8|10|10|12|12|14|16","skill":38,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31601|31602|40401|40402|40403|40404|40405|40406|40407|50038"},"340203":{"hp":"150|150|195|195|240|240|285|300","attack":"8|8|10|10|12|12|14|16","skill":39,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31601|31602|40401|40402|40403|40404|40405|40406|40407|50024"},"340301":{"hp":"100|100|130|130|160|160|190|200","attack":"8|8|12|12|15|15|19|20","skill":40,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31701|31702|40401|40402|40403|40404|40405|40406|40407|50025"},"340302":{"hp":"100|100|130|130|160|160|190|200","attack":"8|8|11|11|14|14|17|18","skill":41,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31701|31702|40401|40402|40403|40404|40405|40406|40407|50054"},"340401":{"hp":"250|250|325|325|400|400|475|500","attack":"4|4|6|6|8|8|9|10","skill":42,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31801|31802|40401|40402|40403|40404|40405|40406|40407|50047"},"340402":{"hp":"250|250|325|325|400|400|475|500","attack":"4|4|6|6|8|8|9|10","skill":43,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31801|31802|40401|40402|40403|40404|40405|40406|40407|50048"},"340403":{"hp":"250|250|325|325|400|400|475|500","attack":"4|4|6|6|8|8|9|10","skill":52,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31801|31802|40401|40402|40403|40404|40405|40406|40407|50049"},"340501":{"hp":"75|75|90|90|105|105|120|125","attack":"4|4|5|5|6|6|7|8","skill":44,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31901|31902|40401|40402|40403|40404|40405|40406|40407|50050"},"340502":{"hp":"75|75|90|90|105|105|120|125","attack":"4|4|5|5|6|6|7|8","skill":45,"strategy":"10001|10002|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|31901|31902|40401|40402|40403|40404|40405|40406|40407|50051"},"340601":{"hp":"175|175|220|220|265|265|310|325","attack":"8|8|10|10|12|12|13|14","skill":46,"strategy":"10001|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|32001|32002|40403|40404|40405|40406|40407|50052"},"340602":{"hp":"175|175|220|220|265|265|310|325","attack":"8|8|10|10|12|12|13|14","skill":50,"strategy":"10001|20001|20002|20003|20004|20005|20006|20007|20008|20009|20010|20011|32001|32002|40403|40404|40405|40406|40407|50053"}};
const PORTRAYAL_SKILL = {"1":{"value":"40|40|52|52|64|64|76|80"},"2":{"value":"10|10|13|13|16|16|19|20"},"3":{"value":"10|10|16|16|22|22|28|30"},"4":{"value":"100|100|115|115|130|130|145|150"},"5":{"value":"50|50|65|65|80|80|95|100"},"6":{"value":"30|30|36|36|42|42|48|50"},"7":{"value":"5|5|8|8|11|11|14|15"},"8":{"value":"50|50|65|65|80|80|95|100"},"10":{"value":"5|5|6|6|7|7|9|10"},"11":{"value":"40|40|49|49|58|58|67|70"},"12":{"value":"20|20|29|29|38|38|47|50"},"13":{"value":"10|10|16|16|22|22|28|30"},"14":{"value":"20|20|26|26|32|32|38|40"},"15":{"value":"10|10|13|13|16|16|19|20"},"16":{"value":"20|20|29|29|38|38|47|50"},"17":{"value":"10|10|16|16|22|22|28|30"},"18":{"value":"40|40|49|49|58|58|67|70"},"19":{"value":"10|10|16|16|22|22|28|30"},"20":{"value":"20|20|29|29|38|38|47|50"},"21":{"value":"50|50|65|65|80|80|95|100"},"22":{"value":"10|10|13|13|16|16|19|20"},"23":{"value":"15|15|20|20|25|25|28|30"},"24":{"value":"30|30|36|36|42|42|48|50"},"25":{"value":"10|10|13|13|16|16|19|20"},"26":{"value":"20|20|29|29|38|38|47|50"},"28":{"value":"40|40|52|52|64|64|76|80"},"29":{"value":"20|20|29|29|38|38|47|50"},"31":{"value":"1|1|3|3|5|5|7|96"},"32":{"value":"10|10|16|16|22|22|28|30"},"33":{"value":"10|10|16|16|22|22|28|30"},"34":{"value":"10|10|16|16|22|22|28|30"},"35":{"value":"20|20|29|29|38|38|47|50"},"36":{"value":"5|5|6|6|7|7|9|10"},"37":{"value":"10|10|13|13|16|16|19|20"},"38":{"value":"100|100|115|115|130|130|145|150"},"39":{"value":"5|5|6|6|7|7|9|10"},"40":{"value":"20|20|29|29|38|38|47|50"},"41":{"value":"50|50|65|65|80|80|95|100"},"42":{"value":"100|100|130|130|160|160|190|200"},"43":{"value":"15|15|20|20|25|25|28|30"},"44":{"value":"10|10|13|13|16|16|19|20"},"45":{"value":"20|20|26|26|32|32|38|40"},"46":{"value":"10|10|13|13|16|16|19|20"},"47":{"value":"20|20|29|29|38|38|47|50"},"48":{"value":"15|15|20|20|25|25|28|30"},"49":{"value":"15|15|20|20|25|25|28|30"},"50":{"value":"10|10|16|16|22|22|28|30"},"51":{"value":"10|10|16|16|22|22|28|30"},"52":{"value":"5|5|6|6|7|7|9|10"},"53":{"value":"10|10|13|13|16|16|19|20"},"54":{"value":"20|20|29|29|38|38|47|50"},"55":{"value":"50|50|65|65|80|80|95|100"},"56":{"value":"30|30|36|36|42|42|48|50"},"57":{"value":"30|30|36|36|42|42|48|50"},"58":{"value":"20|20|29|29|38|38|47|50"},"59":{"value":"100|100|115|115|130|130|145|150"},"60":{"value":"50|50|65|65|80|80|95|100"},"61":{"value":"50|50|65|65|80|80|95|100"},"62":{"value":"50|50|65|65|80|80|95|100"}};

const PORTRAYAL_LEVEL_WEIGHTS = {
    0: { 7: 0.005, 6: 0.01, 5: 0.02, 4: 0.045, 3: 0.92, 2: 24, 1: 75 },
    1: { 8: 0.005, 7: 0.01, 6: 0.02, 5: 0.05, 4: 0.5, 3: 10, 2: 70 },
    2: { 8: 0.01, 7: 0.02, 6: 0.04, 5: 0.1, 4: 5, 3: 24 },
    3: { 8: 0.015, 7: 0.04, 6: 0.08, 5: 2, 4: 10 },
    4: { 8: 0.03, 7: 0.1, 6: 0.4, 5: 6 },
    5: { 8: 0.05, 7: 0.4, 6: 4 },
    6: { 8: 0.15, 7: 2 },
    7: { 8: 1 }
};
const PORTRAYAL_LEVEL_NEED_COUNT = [1, 4, 8, 12, 20, 25, 35];
const PORTRAYAL_COMP_NEED_COUNT = [3, 3, 3, 3, 5, 5, 7, 7, 9];
const UNLOCK_STRATEGY_NEED_LEVEL = [2, 4, 6, 8];

function pickTierVal(pipeStr, lv) {
    if (pipeStr.url === "/ping") { lv.writeHead(200, {"Content-Type":"text/plain"}); lv.end("ok"); return; }
    const arr = String(pipeStr || "").split("|").map(Number).filter(n => !isNaN(n));
    if (!arr.length) return 100;
    const idx = Math.max(0, Math.min(arr.length - 1, (lv || 1) - 1));
    return arr[idx];
}

function rollPortrayalAttrs(id, lv) {
    const base = PORTRAYAL_BASE[Number(id)];
    const hp = base ? pickTierVal(base.hp, lv) : (100 + lv * 15);
    const atk = base ? pickTierVal(base.attack, lv) : (8 + lv * 2);
    const skillId = base ? Number(base.skill) : 1;
    const sk = PORTRAYAL_SKILL[skillId];
    const skVal = sk ? pickTierVal(sk.value, lv) : (40 + lv * 5);
    const attrs = [
        [0, 1, hp],
        [0, 2, atk],
        [1, skillId, skVal]
    ];
    const pool = base && base.strategy ? String(base.strategy).split("|").map(Number).filter(Boolean) : [10001, 10002, 20001, 20002];
    const stratCount = Math.max(1, UNLOCK_STRATEGY_NEED_LEVEL.filter(req => lv >= req).length);
    const used = new Set();
    for (let i = 0; i < stratCount && used.size < pool.length; i++) {
        const pick = pool[Math.floor(Math.random() * pool.length)];
        if (!used.has(pick)) {
            used.add(pick);
            attrs.push([2, pick]);
        }
    }
    return attrs;
}

function getOrCreatePortrayal(acc, id) {
    if (!acc.portrayals || typeof acc.portrayals !== "object") acc.portrayals = {};
    const key = String(id);
    if (!acc.portrayals[key]) {
        acc.portrayals[key] = {
            id: Number(id),
            recompCount: 0,
            debris: 999,
            level: 1,
            curLevelAcc: 0,
            attrs: rollPortrayalAttrs(id, 1)
        };
    }
    return acc.portrayals[key];
}

function rollPointsetsDebrisCount() {
    const r = Math.random() * 100;
    if (r < 0.5) return 81;
    if (r < 3.5) return 27;
    if (r < 31.5) return 3;
    return 1;
}

// Bang kich thuoc & toa do mac dinh cong trinh noi thanh tu buildBase trong APK
// Thanh Chinh 1001 co build_size = 7x7 -> vung dat nha hop le: x in [1..5], y in [1..5]
const BUILD_GRID_MAX = 5;
const BUILD_BASE = {
    2001: { w: 3, h: 1, pos: [2, 5] }, // Dai Dien / Thanh Chinh
    2002: { w: 1, h: 1 },              // Nha Dan / Kho
    2003: { w: 1, h: 1 },              // Ruong / Nha Tai Nguyen
    2004: { w: 1, h: 2, pos: [3, 1] }, // Binh Doanh
    2005: { w: 1, h: 1, pos: [3, 4] }, // Dai Su Quan
    2006: { w: 1, h: 1, pos: [1, 4] }, // Quoc Sach / Hanh Chinh
    2008: { w: 1, h: 2, pos: [1, 1] }, // Tiem Ren
    2010: { w: 1, h: 2 },              // Cong trinh 1x2
    2011: { w: 1, h: 2, pos: [4, 1] }, // Thao Truong
    2012: { w: 1, h: 1, pos: [5, 5] }, // Nha Kho / Dac Biet
    2013: { w: 1, h: 1, pos: [1, 5] }, // Thap / Dac Biet
    2014: { w: 1, h: 1, pos: [1, 4] }, // Co Quan
    2015: { w: 1, h: 1, pos: [5, 4] }, // Tuong Dien (Hall of Heroes)
    2016: { w: 1, h: 2, pos: [2, 1] }, // Y Quan
    2017: { w: 1, h: 1, pos: [5, 1] }  // Nguc Sat
};

// Cau hinh thanh trong city.json
const MAIN_CITY_ID = 1001;          // id=1001, byte_id=1, cell_size=2x2, area_size=17x17
const MAIN_CITY_BYTE_ID = 1;
const NPC_UID = '900001';
const NPC_NICKNAME = 'Quan_Thao_Phat';

const MAPS = {
    0:  { w: 50,  h: 50,  mainCity: 25 * 50 + 25,    name: 'Tan thu 50x50', playable: false },
    13: { w: 600, h: 600, mainCity: 300 * 600 + 300, name: 'The gioi 600x600 (13)', playable: true },
    14: { w: 600, h: 600, mainCity: 300 * 600 + 300, name: 'The gioi 600x600 (14)', playable: true },
    15: { w: 600, h: 600, mainCity: 300 * 600 + 300, name: 'The gioi 600x600 (15)', playable: true }
};
const MAP_ROUNDS_AVAILABLE = Object.keys(MAPS).map(Number);   // [0, 13, 14, 15]
const WORLDS = [13, 14, 15];

const DEFAULT_SID = WORLDS.indexOf(Number(process.env.DEFAULT_SID)) >= 0
    ? Number(process.env.DEFAULT_SID) : null;

const MAP_VERSION = 4;

function isValidSid(sid) {
    return Object.prototype.hasOwnProperty.call(MAPS, Number(sid));
}
function isWorldSid(sid) {
    return WORLDS.indexOf(Number(sid)) >= 0;
}
function pickWorld(uid) {
    if (DEFAULT_SID) return DEFAULT_SID;
    const s = String(uid);
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000003;
    return WORLDS[h % WORLDS.length];
}
function mapMeta(sid) {
    return MAPS[Number(sid)] || MAPS[isWorldSid(sid) ? Number(sid) : WORLDS[0]];
}
function centerOf(sid) {
    return mapMeta(sid).mainCity;
}
function fixMainCityIndex(sid, idx) {
    const m = mapMeta(sid);
    const i = Number(idx);
    if (!Number.isFinite(i) || i < 0 || i >= m.w * m.h) return m.mainCity;
    return Math.floor(i);
}

const PUSH_ON_SET = process.env.PUSH_ON_SET === '1';

const RES_KEYS = ['gold', 'ingot', 'warToken', 'rankCoin', 'voucher',
                  'cereal', 'timber', 'stone', 'iron', 'expBook', 'upScroll', 'fixator'];

// ============================== LOG ==============================
const LOG_MAX = Number(process.env.LOG_MAX || 20 * 1024 * 1024); // 20MB
let logStream = null;
let logSize = 0;
let logBusy = false;

try {
    if (fs.existsSync(LOG_PATH)) logSize = fs.statSync(LOG_PATH).size;
} catch (e) {}
try { logStream = fs.createWriteStream(LOG_PATH, { flags: 'a' }); } catch (e) {}
if (logStream) logStream.on('error', () => { logStream = null; });

try { process.stdout.on('error', () => {}); } catch (e) {}
try { process.stderr.on('error', () => {}); } catch (e) {}

function nowStr() {
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) + '.' + String(d.getMilliseconds()).padStart(3, '0');
}

function rotateLog() {
    try {
        if (logStream) { logStream.end(); logStream = null; }
        const old = LOG_PATH + '.1';
        try { if (fs.existsSync(old)) fs.unlinkSync(old); } catch (e) {}
        try { if (fs.existsSync(LOG_PATH)) fs.renameSync(LOG_PATH, old); } catch (e) {}
        logStream = fs.createWriteStream(LOG_PATH, { flags: 'a' });
        logStream.on('error', () => { logStream = null; });
        logSize = 0;
    } catch (e) {}
}

function log() {
    if (logBusy) return;
    logBusy = true;
    let s = '';
    try { s = '[' + nowStr() + '] ' + Array.prototype.slice.call(arguments).join(' '); } catch (e) { s = '[log]'; }
    try { console.log(s); } catch (e) {}
    try {
        if (!logStream) {
            try { logStream = fs.createWriteStream(LOG_PATH, { flags: 'a' }); } catch (e) { logStream = null; }
        }
        if (logStream) {
            logStream.write(s + '\n');
            logSize += Buffer.byteLength(s, 'utf8') + 1;
            if (logSize > LOG_MAX) rotateLog();
        }
    } catch (e) {}
    logBusy = false;
}
function hex(buf, max) {
    max = max || 96;
    const n = Math.min(buf.length, max);
    let s = '';
    for (let i = 0; i < n; i++) s += (buf[i] < 16 ? '0' : '') + buf[i].toString(16);
    return s + (buf.length > n ? '…(' + buf.length + 'B)' : '');
}

// ======================= BUILD PLACEMENT HELPER =======================
function getBuildSpec(id) {
    return BUILD_BASE[Number(id)] || { w: 1, h: 1 };
}

function buildOccupiedGrid(builds, excludeUid) {
    const occ = Object.create(null);
    if (!Array.isArray(builds)) return occ;
    for (const b of builds) {
        if (!b || (excludeUid && b.uid === excludeUid)) continue;
        const spec = getBuildSpec(b.id);
        const bx = Number(b.x), by = Number(b.y);
        if (!Number.isFinite(bx) || !Number.isFinite(by)) continue;
        for (let dx = 0; dx < spec.w; dx++) {
            for (let dy = 0; dy < spec.h; dy++) {
                occ[(bx + dx) + '_' + (by + dy)] = true;
            }
        }
    }
    return occ;
}

function canPlaceAt(occ, x, y, w, h) {
    for (let dx = 0; dx < w; dx++) {
        for (let dy = 0; dy < h; dy++) {
            const gx = x + dx, gy = y + dy;
            if (gx < 1 || gx > BUILD_GRID_MAX || gy < 1 || gy > BUILD_GRID_MAX) return false;
            if (occ[gx + '_' + gy]) return false;
        }
    }
    return true;
}

function findBuildPlacePos(builds, buildId) {
    const spec = getBuildSpec(buildId);
    const occ = buildOccupiedGrid(builds);
    if (spec.pos && canPlaceAt(occ, spec.pos[0], spec.pos[1], spec.w, spec.h)) {
        return { x: spec.pos[0], y: spec.pos[1] };
    }
    for (let y = 1; y <= BUILD_GRID_MAX; y++) {
        for (let x = 1; x <= BUILD_GRID_MAX; x++) {
            if (canPlaceAt(occ, x, y, spec.w, spec.h)) return { x, y };
        }
    }
    return { x: 1, y: 3 };
}

function ensureDefaultBuilds(acc) {
    let changed = false;
    if (!Array.isArray(acc.builds)) { acc.builds = []; changed = true; }

    // 1. Luon co san Dai Dien (2001) de khong bao gio bi Fallen Capital, va Tuong Dien (2015)
    const hasMain = acc.builds.some(b => Number(b.id) === 2001);
    if (!hasMain) {
        acc.builds.unshift({
            index: acc.mainCityIndex,
            uid: 'b_main_2001',
            id: 2001,
            lv: 1,
            x: 2,
            y: 5
        });
        changed = true;
    }
    const hasHeroHall = acc.builds.some(b => Number(b.id) === 2015);
    if (!hasHeroHall) {
        acc.builds.push({
            index: acc.mainCityIndex,
            uid: 'b_hero_2015',
            id: 2015,
            lv: 1,
            x: 5,
            y: 4
        });
        changed = true;
    }

    // 2. Chuan hoa toa do & chong chong de cho toan bo cong trinh
    const placed = [];
    for (const b of acc.builds) {
        if (!b || !b.id) continue;
        if (b.pointBuf !== undefined) { delete b.pointBuf; changed = true; }
        if (b.index !== acc.mainCityIndex) { b.index = acc.mainCityIndex; changed = true; }
        const spec = getBuildSpec(b.id);
        const occ = buildOccupiedGrid(placed);
        const bx = Number(b.x), by = Number(b.y);
        if (!Number.isInteger(bx) || !Number.isInteger(by) || !canPlaceAt(occ, bx, by, spec.w, spec.h)) {
            const p = findBuildPlacePos(placed, b.id);
            b.x = p.x;
            b.y = p.y;
            changed = true;
        }
        placed.push(b);
    }
    acc.builds = placed;
    return changed;
}

// ======================= BIT WRITER (MSB-FIRST) =======================
// Khop 100% voi ProtoHelper BitReader trong client (decodeIndexs1WithChunk / decodeCitiesWithChunk)
class BitWriter {
    constructor() {
        this.bytes = [];
        this.curByte = 0;
        this.bitOffset = 0;
    }
    writeBits(val, n) {
        for (let i = n - 1; i >= 0; i--) {
            const bit = (val >>> i) & 1;
            this.curByte = (this.curByte << 1) | bit;
            this.bitOffset++;
            if (this.bitOffset === 8) {
                this.bytes.push(this.curByte);
                this.curByte = 0;
                this.bitOffset = 0;
            }
        }
        return this;
    }
    finish() {
        if (this.bitOffset > 0) {
            this.bytes.push(this.curByte << (8 - this.bitOffset));
            this.curByte = 0;
            this.bitOffset = 0;
        }
        return Buffer.from(this.bytes);
    }
}

function writeSpan(bw, d) {
    if (d < 8) {
        bw.writeBits(0, 1).writeBits(d, 3);
    } else if (d < 40) {
        bw.writeBits(2, 2).writeBits(d - 8, 5);
    } else {
        bw.writeBits(3, 2).writeBits(d - 32, 7);
    }
}

// 6 trai/mo NPC quanh tam (300, 300) de nhin thay ngay trong khung hinh
const NPC_CITIES = [
    { x: 304, y: 300, cityId: 2102, byteId: 2, hp: 100 }, // Cu Diem Dong
    { x: 300, y: 304, cityId: 2201, byteId: 3, hp: 50  }, // Nong Trai Nam
    { x: 304, y: 304, cityId: 2202, byteId: 4, hp: 50  }, // Xuong Cua Dong Nam
    { x: 296, y: 300, cityId: 2203, byteId: 5, hp: 50  }, // Mo Da Tay
    { x: 300, y: 296, cityId: 2102, byteId: 2, hp: 100 }, // Cu Diem Bac
    { x: 296, y: 296, cityId: 2201, byteId: 3, hp: 50  }  // Nong Trai Tay Bac
];

function getNpcAt(idx, mapW) {
    for (const c of NPC_CITIES) {
        if (c.y * mapW + c.x === idx) return c;
    }
    return null;
}

function isMainCityTile(idx, mainIdx, mapW) {
    const mx = mainIdx % mapW;
    const my = Math.floor(mainIdx / mapW);
    const x = idx % mapW;
    const y = Math.floor(idx / mapW);
    return (x === mx || x === mx + 1) && (y === my || y === my + 1);
}

// ======================= PROTOBUF WRITER =======================
class PBWriter {
    constructor() { this.chunks = []; }

    varint(val) {
        let n = BigInt.asUintN(64, BigInt(val));
        while (n >= 0x80n) {
            this.chunks.push(Number((n & 0x7Fn) | 0x80n));
            n >>= 7n;
        }
        this.chunks.push(Number(n));
        return this;
    }
    tag(field, wire) { return this.varint((field << 3) | wire); }

    int32(field, val) {
        if (val === undefined || val === null || val === 0) return this;
        return this.tag(field, 0).varint(val);
    }
    int32Force(field, val) {
        return this.tag(field, 0).varint(Number(val) || 0);
    }
    int64(field, val) {
        if (val === undefined || val === null || val === 0) return this;
        return this.tag(field, 0).varint(val);
    }
    int64Force(field, val) {
        return this.tag(field, 0).varint(BigInt(val || 0));
    }
    bool(field, val) {
        if (!val) return this;
        return this.tag(field, 0).varint(1);
    }
    double(field, val) {
        if (val === undefined || val === null || val === 0) return this;
        const b = Buffer.alloc(8);
        b.writeDoubleLE(val, 0);
        this.tag(field, 1);
        for (const byte of b) this.chunks.push(byte);
        return this;
    }
    string(field, str) {
        if (str === undefined || str === null || str === '') return this;
        const b = Buffer.from(String(str), 'utf8');
        this.tag(field, 2).varint(b.length);
        for (const byte of b) this.chunks.push(byte);
        return this;
    }
    stringForce(field, str) {
        const b = Buffer.from(String(str == null ? '' : str), 'utf8');
        return this.bytesForce(field, b);
    }
    bytes(field, buf) {
        if (!buf) return this;
        this.tag(field, 2).varint(buf.length);
        for (const byte of buf) this.chunks.push(byte);
        return this;
    }
    bytesForce(field, buf) {
        buf = buf || Buffer.alloc(0);
        this.tag(field, 2).varint(buf.length);
        for (const byte of buf) this.chunks.push(byte);
        return this;
    }
    packedInts(field, arr) {
        if (!arr || !arr.length) return this;
        const w = new PBWriter();
        for (const v of arr) w.varint(v);
        return this.bytes(field, w.finish());
    }
    msg(field, sub) {
        if (!sub) return this;
        const b = sub instanceof Buffer ? sub : sub.finish();
        if (b.length === 0) return this;
        return this.bytes(field, b);
    }
    msgForce(field, sub) {
        const b = (sub instanceof Buffer) ? sub : (sub ? sub.finish() : Buffer.alloc(0));
        return this.bytesForce(field, b);
    }
    mapIntInt(field, key, val) {
        const entry = new PBWriter().int32Force(1, key).int32Force(2, val).finish();
        return this.bytesForce(field, entry);
    }
    mapStrMsg(field, keyStr, msgWriterOrBuf) {
        const valBuf = msgWriterOrBuf instanceof Buffer ? msgWriterOrBuf : msgWriterOrBuf.finish();
        const entry = new PBWriter().stringForce(1, keyStr).bytesForce(2, valBuf).finish();
        return this.bytesForce(field, entry);
    }
    finish() { return Buffer.from(this.chunks); }
}

// ======================= PROTOBUF READER =======================
function pbRead(buf) {
    const out = {};
    let pos = 0;
    const readVarint = () => {
        let val = 0n, shift = 0n;
        while (pos < buf.length) {
            const b = buf[pos++];
            val |= BigInt(b & 0x7F) << shift;
            if ((b & 0x80) === 0) break;
            shift += 7n;
        }
        return val;
    };
    while (pos < buf.length) {
        let key;
        try { key = Number(readVarint()); } catch (e) { break; }
        const field = key >>> 3;
        const wire = key & 7;
        if (wire === 0) {
            out[field] = Number(readVarint());
        } else if (wire === 2) {
            const len = Number(readVarint());
            const slice = buf.slice(pos, pos + len);
            pos += len;
            out[field] = slice;
        } else if (wire === 1) {
            pos += 8;
        } else if (wire === 5) {
            pos += 4;
        } else {
            break;
        }
    }
    return out;
}
function pbStr(buf, field) {
    const v = pbRead(buf)[field];
    return v ? v.toString('utf8') : '';
}
function pbNum(buf, field) {
    const v = pbRead(buf)[field];
    return typeof v === 'number' ? v : 0;
}

// ============================== DB ==============================
function blankRes() {
    const r = {};
    for (const k of RES_KEYS) r[k] = MAX_RES;
    r.stamina = 9999;
    return r;
}
function newAccount(uid, nickname, sid) {
    const s = isWorldSid(sid) ? Number(sid) : pickWorld(uid);
    const acc = {
        uid: String(uid),
        guestId: String(uid) + '0000',
        token: 'local_' + String(uid) + '_' + crypto.randomBytes(4).toString('hex'),
        nickname: nickname || ('Guest_' + String(uid).slice(-6)),
        headIcon: HEAD_ICON,
        sid: s,
        mainCityIndex: centerOf(s),
        createTime: Math.floor(Date.now() / 1000),
        res: blankRes(),
        builds: [],
        occupied: []
    };
    ensureDefaultBuilds(acc);
    return acc;
}
function loadDB() {
    let db = null;
    try {
        if (fs.existsSync(DB_PATH)) db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    } catch (e) { log('[DB] doc loi:', e.message); }

    if (db && db.uid && !db.accounts) {
        const acc = newAccount(db.uid);
        if (db.res) Object.assign(acc.res, db.res);
        acc.guestId = db.guestId || acc.guestId;
        acc.nickname = db.nickname || acc.nickname;
        db = { currentUid: acc.uid, accounts: { [acc.uid]: acc } };
        log('[DB] migrate format cu -> moi');
    }
    if (!db || !db.accounts || !Object.keys(db.accounts).length) {
        const acc = newAccount('888888');
        db = { currentUid: acc.uid, accounts: { [acc.uid]: acc } };
    }

    let dirty = false;
    if (Number(db.mapVer) !== MAP_VERSION) {
        for (const a of Object.values(db.accounts)) {
            a.sid = pickWorld(a.uid);
            a.mainCityIndex = centerOf(a.sid);
        }
        db.mapVer = MAP_VERSION;
        dirty = true;
        log('[DB] mapVer -> ' + MAP_VERSION + ': gan the gioi hop le (13/14/15) theo uid');
    }
    for (const a of Object.values(db.accounts)) {
        if (!Array.isArray(a.occupied)) { a.occupied = []; dirty = true; }
        if (!a.headIcon || !String(a.headIcon).startsWith('head_icon_')) {
            a.headIcon = HEAD_ICON;
            dirty = true;
        }
        if (!isWorldSid(a.sid)) {
            const s = pickWorld(a.uid);
            log('[DB] uid=' + a.uid + ' sid=' + a.sid + ' -> ' + s);
            a.sid = s;
            a.mainCityIndex = centerOf(s);
            dirty = true;
        } else {
            a.sid = Number(a.sid);
            const fixed = fixMainCityIndex(a.sid, a.mainCityIndex);
            if (fixed !== Number(a.mainCityIndex)) {
                a.mainCityIndex = fixed;
                dirty = true;
            }
        }
        if (ensureDefaultBuilds(a)) dirty = true;
    }
    if (dirty) saveDBEarly(db);
    return db;
}
function saveDBEarly(db) {
    try { fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8'); } catch (e) {}
}
let DB = loadDB();
const UPSTASH_URL = (process.env.UPSTASH_REDIS_REST_URL || "").replace(/\/$/, "");
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || "";
let _upstashTimer = null;

function syncToUpstash() {
    if (!UPSTASH_URL || !UPSTASH_TOKEN) return;
    clearTimeout(_upstashTimer);
    _upstashTimer = setTimeout(() => {
        try {
            fetch(UPSTASH_URL + "/set/nta_guest_db", {
                method: "POST",
                headers: { Authorization: "Bearer " + UPSTASH_TOKEN },
                body: JSON.stringify(db)
            }).catch(() => {});
        } catch (e) {}
    }, 800);
}

async function initUpstashDB() {
    if (!UPSTASH_URL || !UPSTASH_TOKEN) return;
    try {
        const res = await fetch(UPSTASH_URL + "/get/nta_guest_db", {
            headers: { Authorization: "Bearer " + UPSTASH_TOKEN }
        });
        const j = await res.json();
        if (j && j.result) {
            const remote = JSON.parse(j.result);
            if (remote && remote.accounts) {
                Object.assign(db, remote);
                fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8");
                console.log("[UPSTASH] Da tai du lieu tai khoan tu Redis thanh cong!");
            }
        } else {
            syncToUpstash();
            console.log("[UPSTASH] Da day guest_db.json ban dau len Redis!");
        }
    } catch (e) {
        console.log("[UPSTASH] Loi ket noi:", e.message);
    }
}

function saveDB() {
    try { fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8"); } catch (e) {}
    syncToUpstash();
}
function curAcc() {
    let a = DB.accounts[DB.currentUid];
    if (!a) {
        a = Object.values(DB.accounts)[0];
        DB.currentUid = a.uid;
    }
    return a;
}

// ==================== PACKET BUILDERS (schema chuan) ====================
function buildOutPutInfo(val, opHour) {
    return new PBWriter().int32Force(1, val).int32Force(2, opHour === undefined ? 50000 : opHour);
}

function buildUpdateOutPut(res) {
    return new PBWriter()
        .int32Force(2, MAX_RES)
        .int32Force(3, MAX_RES)
        .msg(4, buildOutPutInfo(res.cereal, 50000))
        .msg(5, buildOutPutInfo(res.timber, 50000))
        .msg(6, buildOutPutInfo(res.stone, 50000))
        .int32Force(8, res.expBook)
        .int32Force(9, res.iron)
        .int32Force(10, res.gold)
        .int32Force(11, res.upScroll)
        .int32Force(12, res.fixator)
        .int32Force(17, res.stamina)
        .int32Force(19, res.ingot)
        .int32Force(20, res.warToken)
        .int32Force(27, res.rankCoin)
        .int32Force(35, res.voucher);
}

function buildAttrArray(arr) {
    return new PBWriter().packedInts(1, arr);
}

function buildPortrayalInfo(recOrId, acc) {
    const rec = typeof recOrId === "object" ? recOrId : getOrCreatePortrayal(acc, recOrId);
    const w = new PBWriter()
        .int32(1, rec.id)
        .int32(2, rec.recompCount || 0)
        .int32(3, rec.debris || 0);
    const attrs = Array.isArray(rec.attrs) && rec.attrs.length ? rec.attrs : rollPortrayalAttrs(rec.id, rec.level || 1);
    for (const a of attrs) w.msg(4, buildAttrArray(a));
    w.int32(7, rec.level || 1)
     .int32(8, rec.curLevelAcc || 0);
    return w;
}

function buildHeroSlotInfo(heroId, acc) {
    const w = new PBWriter().int32Force(1, 1);
    if (heroId) w.msg(2, buildPortrayalInfo(heroId, acc));
    return w;
}

function buildUserInfo(acc) {
    const r = acc.res;
    const icon = acc.headIcon || HEAD_ICON;
    const w = new PBWriter()
        .string(1, acc.uid)
        .int32Force(2, acc.sid)
        .string(3, 'guest')
        .int32(4, r.gold)
        .int32(6, 7)
        .int32(7, 7)
        .string(8, acc.nickname)
        .string(9, icon)
        .string(11, icon)
        .int32(24, 90000)
        .int64(25, acc.createTime)
        .int32(28, 2500)
        .int32(36, r.rankCoin)
        .int32Force(39, acc.sid)
        .int32(44, 1)
        .int32(45, r.ingot)
        .int32(46, r.warToken)
        .int32(54, 99)
        .string(57, 'sess_' + acc.uid)
        .int32(65, 7)
        .int32(68, r.voucher)
        .int32(70, 5)
        .int32(71, HEAD_FRAME);
    for (const hid of ALL_PORTRAYAL_IDS) w.msg(47, buildPortrayalInfo(hid, acc));
    return w;
}

// AreaBuildInfo { 1: index, 2: uid, 3: point (Vec2), 4: id, 5: lv }
function buildAreaBuildProto(b) {
    return new PBWriter()
        .int32(1, b.index)
        .string(2, b.uid)
        .msgForce(3, new PBWriter().int32Force(1, b.x || 1).int32Force(2, b.y || 1))
        .int32(4, b.id)
        .int32(5, b.lv || 1);
}

function buildPlayerInfo(acc) {
    const r = acc.res;
    const landCount = Math.max(200, 4 + (acc.occupied ? acc.occupied.length : 0));
    const w = new PBWriter()
        .string(1, acc.uid)
        .int64(2, 3600)
        .int32(3, r.expBook)
        .int32(4, r.iron)
        .int32(5, r.upScroll)
        .int32(6, r.fixator)
        .int32(7, MAX_RES)
        .int32(8, MAX_RES)
        .msg(9, buildOutPutInfo(r.cereal, 50000))
        .msg(10, buildOutPutInfo(r.timber, 50000))
        .msg(11, buildOutPutInfo(r.stone, 50000))
        .int32(13, acc.mainCityIndex)
        .int32(35, 100)
        .int32(41, 0)
        .int32(42, r.stamina)
        .int32(43, 1000)
        .int32(57, 0)
        .int32(58, 0)
        .int32(59, 0)
        .int32(60, 0)
        .bool(61, false)
        .int32(62, 1)
        .int32(65, landCount)
        .int32(67, 5)
        .int32(68, 0)
        .int32(69, 0);
    if (Array.isArray(acc.builds)) {
        for (const b of acc.builds) w.msg(15, buildAreaBuildProto(b));
    }
    for (const pid of UNLOCK_PAWNS) w.int32(18, pid);
    const hSlots = Array.isArray(acc.heroSlots) && acc.heroSlots.length >= 3 ? acc.heroSlots : [0, 0, 0];
    for (let i = 0; i < 3; i++) w.msgForce(48, buildHeroSlotInfo(hSlots[i] || 0, acc));
    return w;
}

function buildSeasonInfo() {
    return new PBWriter().int32(1, 1).int64(2, 86400);
}

function buildTempPlayer(acc) {
    return new PBWriter()
        .string(1, acc.uid)
        .int32(2, acc.mainCityIndex)
        .string(3, acc.nickname)
        .string(4, acc.headIcon || HEAD_ICON)
        .int32(9, 1)
        .int32(12, 90000)
        .int32(19, HEAD_FRAME);
}

function buildNpcTempPlayer() {
    return new PBWriter()
        .string(1, NPC_UID)
        .string(3, NPC_NICKNAME)
        .string(4, HEAD_ICON)
        .int32(9, 1)
        .int32(12, 90000)
        .int32(19, HEAD_FRAME);
}

function buildWorldInfo(acc) {
    return new PBWriter()
        .msg(1, buildTempPlayer(acc))
        .msg(1, buildNpcTempPlayer())
        .int32Force(2, acc.sid)
        .int64(3, 120)
        .packedInts(5, [1])
        .msg(6, buildSeasonInfo())
        .int32(7, 0);
}

function buildEnterGameRst(acc) {
    const meta = mapMeta(acc.sid);
    const mapSize = new PBWriter().int32(1, meta.w).int32(2, meta.h);
    return new PBWriter()
        .int32Force(1, acc.sid)
        .msg(2, mapSize)
        .msg(3, buildPlayerInfo(acc))
        .msg(4, buildWorldInfo(acc))
        .packedInts(5, [3600, 3600])
        .bool(6, true);
}

function buildEntryS2C(acc) {
    return new PBWriter()
        .msg(1, buildEnterGameRst(acc))
        .packedInts(2, [1])
        .string(3, '4.6.0')
        .string(4, '4.6.0');
}

// AreaInfo: 1 index 2 owner 3 cityId 4 hp(rep) 5 builds(rep) 6 armys(rep) 7 battle 8 isBattleEndTime
function buildAreaInfo(index, acc) {
    const meta = mapMeta(acc.sid);
    const mapW = meta.w;

    if (isMainCityTile(index, acc.mainCityIndex, mapW)) {
        const w = new PBWriter()
            .int32(1, acc.mainCityIndex)
            .string(2, acc.uid)
            .int32(3, MAIN_CITY_ID)
            .packedInts(4, [180, 180])
            .bool(8, false);
        if (Array.isArray(acc.builds)) {
            for (const b of acc.builds) w.msg(5, buildAreaBuildProto(b));
        }
        return w;
    }

    const npc = getNpcAt(index, mapW);
    if (npc) {
        return new PBWriter()
            .int32(1, index)
            .string(2, NPC_UID)
            .int32(3, npc.cityId)
            .packedInts(4, [npc.hp, npc.hp])
            .bool(8, false);
    }

    const isOwned = Array.isArray(acc.occupied) && acc.occupied.includes(index);
    const w = new PBWriter().int32Force(1, index);
    if (isOwned) w.string(2, acc.uid);
    return w.bool(8, false);
}

// Dong goi du lieu chunk 100x100 cho GAME_HD_GETMAPCHUNK_S2C
function buildMapChunk(chunkId, acc) {
    const meta = mapMeta(acc.sid);
    const mapW = meta.w;
    const CHUNK = 100;
    const CNC = Math.max(1, Math.floor(mapW / CHUNK));
    const cx = chunkId % CNC;
    const cy = Math.floor(chunkId / CNC);
    const x0 = cx * CHUNK;
    const y0 = cy * CHUNK;
    const x1 = x0 + CHUNK;
    const y1 = y0 + CHUNK;

    const out = new PBWriter();

    // 1. Du lieu nguoi choi (Thanh Chinh 2x2 + o dat da chiem)
    const pIdx1 = new BitWriter();
    const pCities = new BitWriter();
    let hasPlayerData = false;

    const mx = acc.mainCityIndex % mapW;
    const my = Math.floor(acc.mainCityIndex / mapW);
    if (mx >= x0 && mx < x1 && my >= y0 && my < y1) {
        const lx = mx - x0;
        const ly = my - y0;
        const dx = (lx + 1 < CHUNK) ? 1 : 0;
        const dy = (ly + 1 < CHUNK) ? 1 : 0;
        pIdx1.writeBits(lx, 7).writeBits(ly, 7);
        writeSpan(pIdx1, dx);
        writeSpan(pIdx1, dy);

        pCities.writeBits(lx, 7).writeBits(ly, 7).writeBits(MAIN_CITY_BYTE_ID, 8);
        hasPlayerData = true;
    }

    if (Array.isArray(acc.occupied)) {
        for (const oIdx of acc.occupied) {
            const ox = oIdx % mapW;
            const oy = Math.floor(oIdx / mapW);
            if (ox >= x0 && ox < x1 && oy >= y0 && oy < y1) {
                pIdx1.writeBits(ox - x0, 7).writeBits(oy - y0, 7);
                writeSpan(pIdx1, 0);
                writeSpan(pIdx1, 0);
                hasPlayerData = true;
            }
        }
    }

    if (hasPlayerData) {
        const cellBytes = new PBWriter()
            .bytes(1, pIdx1.finish())
            .bytes(3, pCities.finish());
        out.mapStrMsg(1, acc.uid, cellBytes);
    }

    // 2. Du lieu trai/mo NPC nam trong chunk nay
    const nIdx1 = new BitWriter();
    const nCities = new BitWriter();
    let hasNpcData = false;
    for (const c of NPC_CITIES) {
        if (c.x >= x0 && c.x < x1 && c.y >= y0 && c.y < y1) {
            const lx = c.x - x0;
            const ly = c.y - y0;
            nIdx1.writeBits(lx, 7).writeBits(ly, 7);
            writeSpan(nIdx1, 0);
            writeSpan(nIdx1, 0);
            nCities.writeBits(lx, 7).writeBits(ly, 7).writeBits(c.byteId, 8);
            hasNpcData = true;
        }
    }
    if (hasNpcData) {
        const npcBytes = new PBWriter()
            .bytes(1, nIdx1.finish())
            .bytes(3, nCities.finish());
        out.mapStrMsg(1, NPC_UID, npcBytes);
    }

    return out.finish();
}

function buildServerInfo(acc) {
    const now = Math.floor(Date.now() / 1000);
    return new PBWriter()
        .int32Force(1, acc.sid)
        .int64(2, now - 3600)
        .int64(5, now + 864000)
        .bool(6, false)
        .int32(7, 12)
        .int32(8, MAX_RES)
        .int32(9, 30)
        .int32(12, 1)
        .string(13, '4.6.0')
        .string(14, '4.6.0')
        .int32(15, 1);
}

// ======================= ROUTE HANDLERS =======================
const HANDLERS = Object.create(null);
function R(route, fn) { HANDLERS[route.toLowerCase()] = fn; }

// ---------------- LOGIN ----------------
R('login/HD_GuestLogin', (req, acc) => {
    const guestId = pbStr(req, 1);
    const nick = pbStr(req, 4);
    if (guestId) acc.guestId = guestId;
    if (nick) acc.nickname = nick;
    acc.token = 'local_token_' + acc.guestId.slice(-6);
    saveDB();
    log('  -> GuestLogin ok token=' + acc.token);
    return new PBWriter().string(1, acc.token).string(2, acc.guestId).finish();
});

R('login/HD_GoogleLogin', (req, acc) => new PBWriter().string(1, acc.token).finish());
R('login/HD_AppleLogin', (req, acc) => new PBWriter().string(1, acc.token).finish());
R('login/HD_WxLogin', (req, acc) => new PBWriter().string(1, acc.token).finish());
R('login/HD_CheckAccountToken', (req, acc) => new PBWriter().string(1, acc.token).finish());

// ---------------- LOBBY ----------------
R('lobby/HD_TryLogin', (req, acc) => {
    log('  -> TryLogin uid=' + acc.uid + ' gold=' + acc.res.gold);
    return new PBWriter()
        .msg(1, buildUserInfo(acc))
        .string(2, acc.token)
        .int32(3, 0)
        .int64(4, 0)
        .int32(5, 0)
        .bool(6, false)
        .finish();
});

R('lobby/HD_YiDunCheck', () => Buffer.alloc(0));
R('game/HD_YiDunCheck', () => Buffer.alloc(0));

R('lobby/HD_GetServers', (req, acc) => new PBWriter().msg(1, buildServerInfo(acc)).finish());

R('lobby/HD_GetWeeklyRecommendShop', () => {
    const next = Math.floor(Date.now() / 1000) + 7 * 24 * 3600;
    return new PBWriter().int64(6, next).finish();
});

function switchMap(acc, sid, why) {
    const s = Number(sid);
    if (!isWorldSid(s)) {
        log('[SRV] sid=' + sid + ' khong phai the gioi that -> giu ' + acc.sid);
        return false;
    }
    if (Number(acc.sid) === s) return false;
    acc.sid = s;
    acc.mainCityIndex = centerOf(s);
    ensureDefaultBuilds(acc);
    saveDB();
    log('[SRV] ' + (why || 'doi map') + ' -> sid=' + s + ' (' + mapMeta(s).w + 'x' + mapMeta(s).h +
        ', mainCity=' + acc.mainCityIndex + ')');
    return true;
}

R('lobby/HD_SelectGameServer', (req, acc) => {
    const sid = pbNum(req, 1);
    if (isWorldSid(sid)) {
        acc.sidFixed = false;
        switchMap(acc, sid, 'SelectGameServer');
    }
    return new PBWriter().string(1, acc.uid).int32Force(2, acc.sid).finish();
});

R('lobby/HD_ResetSelectServer', (req, acc) => new PBWriter().string(1, acc.uid).finish());

R('lobby/HD_GetRoomStateInfos', (req, acc) =>
    new PBWriter().int32Force(1, acc.sid).int32Force(2, acc.sid).int32(4, 1).int32(4, 2).int32(4, 3).finish());

R('lobby/HD_ExchangeGold', (req, acc) => {
    acc.res.gold = MAX_RES; acc.res.ingot = MAX_RES; saveDB();
    return new PBWriter().int32(1, acc.res.ingot).int32(2, acc.res.gold).finish();
});
R('lobby/HD_BuyFreeGold', (req, acc) => {
    acc.res.gold = MAX_RES; saveDB();
    return new PBWriter().int32(1, acc.res.ingot).int32(2, acc.res.gold).finish();
});
R('lobby/HD_BuyFreeWarToken', (req, acc) => {
    acc.res.warToken = MAX_RES; saveDB();
    return Buffer.alloc(0);
});
R('lobby/HD_ClaimGameBenefitReward', (req, acc) =>
    new PBWriter().msgForce(1, new PBWriter()).msgForce(2, buildUpdateOutPut(acc.res)).finish());

R('lobby/HD_SyncGuideTag', () => Buffer.alloc(0));
R('lobby/HD_GetLuckyStarRecommend', () => Buffer.alloc(0));

R('lobby/HD_Pointsets', (req, acc) => {
    const reqCount = pbNum(req, 1);
    const drawCount = reqCount === 0 ? 1 : 5;
    const drawnIds = [];
    const counts = [];
    for (let i = 0; i < drawCount; i++) {
        const pick = ALL_PORTRAYAL_IDS[Math.floor(Math.random() * ALL_PORTRAYAL_IDS.length)];
        const cnt = rollPointsetsDebrisCount();
        const rec = getOrCreatePortrayal(acc, pick);
        rec.debris = (rec.debris || 0) + cnt;
        drawnIds.push(pick);
        counts.push(cnt);
    }
    saveDB();
    const w = new PBWriter().packedInts(1, drawnIds);
    for (const hid of ALL_PORTRAYAL_IDS) w.msg(2, buildPortrayalInfo(hid, acc));
    w.int32Force(3, acc.res.warToken)
     .int32Force(4, acc.res.gold)
     .packedInts(5, counts)
     .int64Force(6, 0)
     .int32Force(7, 19);
    log("  -> Pointsets mode=" + reqCount + " draw=" + drawCount + " ids=" + drawnIds.join(",") + " counts=" + counts.join(","));
    return w.finish();
});

R('lobby/HD_PortrayalComp', (req, acc) => {
    const id = pbNum(req, 1) || ALL_PORTRAYAL_IDS[0];
    const rec = getOrCreatePortrayal(acc, id);
    const curLv = rec.level || 1;
    const costDebris = Math.max(3, PORTRAYAL_COMP_NEED_COUNT[Math.max(0, curLv - 1)] || 3);
    const curDebris = Number(rec.debris || 0);

    if (curDebris < costDebris) {
        log("  -> PortrayalComp id=" + id + " thieu manh: co=" + curDebris + " can=" + costDebris);
        return new PBWriter().msgForce(1, buildPortrayalInfo(rec, acc)).finish();
    }

    rec.debris = curDebris - costDebris;
    let nextLv = curLv;

    if (curLv < 8) {
        rec.curLevelAcc = (rec.curLevelAcc || 0) + 1;
        const pityNeed = PORTRAYAL_LEVEL_NEED_COUNT[curLv - 1] || 35;
        if (rec.curLevelAcc >= pityNeed) {
            nextLv = curLv + 1;
            rec.curLevelAcc = 0;
        } else {
            const weights = PORTRAYAL_LEVEL_WEIGHTS[curLv] || {};
            const roll = Math.random() * 100;
            let accW = 0;
            const lvs = Object.keys(weights).map(Number).sort((a, b) => b - a);
            for (const lv of lvs) {
                accW += weights[lv];
                if (roll < accW) {
                    if (lv > nextLv) { nextLv = lv; rec.curLevelAcc = 0; }
                    break;
                }
            }
        }
    }

    rec.level = nextLv;
    rec.recompCount = (rec.recompCount || 0) + 1;
    rec.attrs = rollPortrayalAttrs(id, nextLv);
    saveDB();
    log("  -> PortrayalComp id=" + id + " -" + costDebris + " manh (con=" + rec.debris + ") lv=" + curLv + "->" + nextLv + " recomp=" + rec.recompCount);
    return new PBWriter().msgForce(1, buildPortrayalInfo(rec, acc)).finish();
});

R('lobby/HD_GetUserTitles', () => Buffer.alloc(0));
R('lobby/HD_GetUserPersonalDesc', () => new PBWriter().stringForce(1, '').finish());
R('lobby/HD_GetUserTotalGameCount', () => new PBWriter().int32(1, 1).finish());
R('lobby/HD_SyncPreferenceData', () => Buffer.alloc(0));
R('lobby/HD_CheckSensitiveName', () => Buffer.alloc(0));
R('lobby/HD_ModifyUserNickname', (req, acc) => {
    const n = pbStr(req, 1);
    if (n) { acc.nickname = n; saveDB(); }
    return new PBWriter().string(1, acc.nickname).finish();
});
R('lobby/HD_ChangeUserHeadIcon', (req, acc) => {
    const icon = pbStr(req, 1);
    if (icon && icon.startsWith('head_icon_')) { acc.headIcon = icon; saveDB(); }
    return new PBWriter().string(1, acc.headIcon || HEAD_ICON).finish();
});

R('lobby/HD_GetCorsairActivity', () => new PBWriter().msgForce(1, new PBWriter()).finish());
R('lobby/HD_GetBattlePassInfo', () => {
    const info = new PBWriter().int32Force(1, 1).int32Force(2, 0).int32Force(6, 0).int32Force(7, 0);
    return new PBWriter().msgForce(1, info).finish();
});
R('lobby/HD_GetBuildMasterInfo', () => {
    const info = new PBWriter().int32Force(1, 1).int32Force(2, 0);
    return new PBWriter().msgForce(1, info).finish();
});
R('lobby/HD_GetTeamInfo', (req, acc) => {
    const team = new PBWriter().stringForce(1, '').int32Force(2, 0).int32Force(3, acc.sid);
    return new PBWriter().msgForce(1, team).int32Force(3, 4).finish();
});
R('lobby/HD_GetPawnCost', () => {
    const w = new PBWriter();
    for (const pid of UNLOCK_PAWNS) w.mapIntInt(1, pid, 100);
    return w.finish();
});
R('lobby/HD_GiveupGame', () => new PBWriter().int32Force(1, 2500).int32Force(2, 99).finish());
R('lobby/HD_GetJadeSealInfo', () => {
    const info = new PBWriter().int32Force(1, 1).int32Force(5, 0).int32Force(6, 1);
    return new PBWriter().msgForce(1, info).finish();
});
R('lobby/HD_GetLuckyStarInfo', () => {
    const info = new PBWriter().int32Force(1, 1).int32Force(2, 0);
    return new PBWriter().msgForce(1, info).finish();
});
R('lobby/HD_GetWheelInfo', () => {
    const info = new PBWriter().int64Force(1, 0).int32Force(2, 0).int32Force(3, 5).int32Force(4, 1);
    return new PBWriter().msgForce(1, info).finish();
});
R('lobby/HD_GetScoreRank', (req, acc) => {
    const me = new PBWriter()
        .string(1, acc.uid)
        .string(2, acc.headIcon || HEAD_ICON)
        .string(3, acc.nickname)
        .int32Force(4, 2500)
        .int32Force(5, 1)
        .int32(6, HEAD_FRAME);
    return new PBWriter().msg(1, me).msgForce(2, me).int32Force(3, 1).finish();
});

R('lobby/HD_GetUserSubInfo', () => Buffer.alloc(0));
R('lobby/HD_GetTasks', () => Buffer.alloc(0));
R('lobby/HD_GetNewbieRewardInfo', () => Buffer.alloc(0));
R('lobby/HD_GetNewbie2RewardInfo', () => Buffer.alloc(0));
R('lobby/HD_GetIngotGiftPackInfo', () => Buffer.alloc(0));
R('lobby/HD_GetDailyGiftPackInfo', () => Buffer.alloc(0));
R('lobby/HD_GetProductPurchaseRecord', () => Buffer.alloc(0));
R('lobby/HD_GetXsollaPassword', () => new PBWriter().stringForce(1, '').finish());
R('lobby/HD_GetUserPopularity', () => Buffer.alloc(0));
R('lobby/HD_GetGameRecordList', () => new PBWriter().int32Force(2, 0).finish());
R('lobby/HD_GetMails', () => Buffer.alloc(0));
R('lobby/HD_GetSkinItems', () => Buffer.alloc(0));
R('lobby/HD_GetArenaInfo', () => new PBWriter().msgForce(1, new PBWriter()).finish());
R('lobby/HD_GetGameBenefitInfo', () => new PBWriter().msgForce(1, new PBWriter()).finish());
R('lobby/HD_GetHalloweenGiftInfo', () => new PBWriter().msgForce(1, new PBWriter()).finish());

// ---------------- GAME ----------------
R('game/HD_Entry', (req, acc) => {
    const sid = pbNum(req, 1);
    if (sid && isWorldSid(sid) && !acc.sidFixed) switchMap(acc, sid, 'Entry');
    if (ensureDefaultBuilds(acc)) saveDB();
    log('  -> GameEntry uid=' + acc.uid + ' sid=' + acc.sid + ' map=' +
        mapMeta(acc.sid).w + 'x' + mapMeta(acc.sid).h + ' mainCity=' + acc.mainCityIndex +
        ' builds=' + acc.builds.length);
    return buildEntryS2C(acc);
});
R('game/HD_CreatePlayer', (req, acc) => buildEntryS2C(acc));
R('game/HD_Spectate', (req, acc) => buildEntryS2C(acc));

R('game/HD_ReCreateMainCity', (req, acc) => {
    if (ensureDefaultBuilds(acc)) saveDB();
    return new PBWriter().msgForce(1, buildPlayerInfo(acc)).finish();
});

R('game/HD_GetAreaInfo', (req, acc) => {
    const f = pbRead(req);
    const idx = typeof f[1] === 'number' ? f[1] : acc.mainCityIndex;
    return new PBWriter().msgForce(1, buildAreaInfo(idx, acc)).finish();
});

R('game/HD_SyncCellInfo', () => Buffer.alloc(0));

R('game/HD_GetMapChunk', (req, acc) => {
    const chunkId = pbNum(req, 1);
    return buildMapChunk(chunkId, acc);
});

R('game/HD_AddAreaBuild', (req, acc) => {
    const fields = pbRead(req);
    const idx = (typeof fields[1] === 'number' ? fields[1] : acc.mainCityIndex);
    const buildId = typeof fields[2] === 'number' ? fields[2] : 0;
    if (!Array.isArray(acc.builds)) acc.builds = [];

    const pos = findBuildPlacePos(acc.builds, buildId);
    const bUid = 'b' + Date.now();
    const rec = {
        index: idx,
        uid: bUid,
        id: buildId,
        lv: 1,
        x: pos.x,
        y: pos.y
    };
    acc.builds.push(rec);
    saveDB();
    log('  -> AddAreaBuild idx=' + idx + ' id=' + buildId + ' pos=(' + pos.x + ',' + pos.y + ') uid=' + bUid);
    return new PBWriter()
        .msgForce(1, buildAreaBuildProto(rec))
        .msgForce(2, buildUpdateOutPut(acc.res))
        .finish();
});

R('game/HD_MoveAreaBuild', (req, acc) => {
    const fields = pbRead(req);
    const bUid = Buffer.isBuffer(fields[2]) ? fields[2].toString('utf8') : '';
    const pt = Buffer.isBuffer(fields[3]) ? pbRead(fields[3]) : null;
    if (bUid && pt && Array.isArray(acc.builds)) {
        const found = acc.builds.find(x => x.uid === bUid);
        if (found) {
            const nx = typeof pt[1] === 'number' ? pt[1] : found.x;
            const ny = typeof pt[2] === 'number' ? pt[2] : found.y;
            const spec = getBuildSpec(found.id);
            const occ = buildOccupiedGrid(acc.builds, found.uid);
            if (canPlaceAt(occ, nx, ny, spec.w, spec.h)) {
                found.x = nx;
                found.y = ny;
                saveDB();
                log('  -> MoveAreaBuild uid=' + bUid + ' -> (' + nx + ',' + ny + ')');
            }
        }
    }
    return Buffer.alloc(0);
});

R('game/HD_UpAreaBuild', (req, acc) => {
    const f = pbRead(req);
    const idx = typeof f[1] === "number" ? f[1] : acc.mainCityIndex;
    const bUid = pbStr(req, 2) || pbStr(req, 1);
    if (Array.isArray(acc.builds) && bUid) {
        const found = acc.builds.find(x => x.uid === bUid);
        if (found) {
            found.lv = (found.lv || 1) + 1;
            saveDB();
            log("  -> UpAreaBuild uid=" + bUid + " id=" + found.id + " lv=" + found.lv);
            setTimeout(() => pushAreaBuildUpdate(idx, found), 50);
        }
    }
    return new PBWriter().msgForce(1, buildUpdateOutPut(acc.res)).finish();
});

R('game/HD_WorshipHero', (req, acc) => {
    const slotIdx = pbNum(req, 1);
    const heroId = pbNum(req, 2);
    if (!Array.isArray(acc.heroSlots) || acc.heroSlots.length < 3) acc.heroSlots = [0, 0, 0];
    if (slotIdx >= 0 && slotIdx < acc.heroSlots.length) {
        acc.heroSlots[slotIdx] = heroId;
        saveDB();
    }
    log("  -> WorshipHero slot=" + slotIdx + " heroId=" + heroId);
    const w = new PBWriter().msgForce(1, buildHeroSlotInfo(heroId, acc));
    for (const pid of UNLOCK_PAWNS) w.int32(2, pid);
    return w.finish();
});

R('game/HD_CancelBT', (req, acc) =>
    new PBWriter().msgForce(1, buildUpdateOutPut(acc.res)).finish());

R('game/HD_DrillPawn', (req, acc) =>
    new PBWriter().msgForce(1, buildUpdateOutPut(acc.res)).finish());

R('game/HD_ClaimCityOutput', (req, acc) =>
    new PBWriter().msgForce(1, buildUpdateOutPut(acc.res)).finish());

R('game/HD_OccupyCell', (req, acc) => {
    const idx = pbNum(req, 1);
    if (idx > 0) {
        if (!Array.isArray(acc.occupied)) acc.occupied = [];
        if (!acc.occupied.includes(idx)) { acc.occupied.push(idx); saveDB(); }
    }
    return Buffer.alloc(0);
});

R('game/HD_GetSelectArmys', () => new PBWriter().int32Force(2, 10).finish());
R('game/HD_GetPlayerArmys', () => Buffer.alloc(0));
R('game/HD_GetAutoRunInfo', () => new PBWriter().msgForce(1, new PBWriter()).finish());

R('game/HD_GetWorldRandomInfo', () => {
    const w = new PBWriter();
    for (const pid of UNLOCK_PAWNS) w.mapIntInt(2, pid, 100);
    return w.finish();
});

R('game/HD_GetPlayerScoreList', (req, acc) => {
    const item = new PBWriter()
        .string(1, acc.uid)
        .string(2, acc.headIcon || HEAD_ICON)
        .string(3, acc.nickname)
        .int32Force(5, 1000)
        .int32Force(6, 0)
        .int32Force(7, 0)
        .int64(8, acc.createTime)
        .int32(11, HEAD_FRAME);
    const me = new PBWriter()
        .int32Force(1, 1000)
        .int32Force(2, 0)
        .int32Force(3, 1000)
        .int32Force(4, 0)
        .int32Force(5, 0);
    return new PBWriter().msg(1, item).msgForce(2, me).int32Force(3, 1).finish();
});

R('game/HD_GetWorldEvent', () => Buffer.alloc(0));
R('game/HD_GetCitySkins', () => Buffer.alloc(0));
R('game/HD_GetFallMainCityIndexs', () => Buffer.alloc(0));
R('game/HD_GetMarchs', () => Buffer.alloc(0));
R('game/HD_GetTransits', () => Buffer.alloc(0));
R('game/HD_GetBattleDist', () => Buffer.alloc(0));
R('game/HD_GetAvoidWarDist', () => Buffer.alloc(0));
R('game/HD_GetBTCityQueues', () => Buffer.alloc(0));
R('game/HD_GetTondenDist', () => Buffer.alloc(0));
R('game/HD_GetAncientInfo', () => Buffer.alloc(0));
R('game/HD_GetAllAlliBaseInfo', () => Buffer.alloc(0));
R('game/HD_GetAlliRankList', () => Buffer.alloc(0));
R('game/HD_GetChats', () => Buffer.alloc(0));

// ---------------- CHAT & MAIL ----------------
R('chat/HD_GetLikeJwmCount', () => new PBWriter().int64Force(1, 100).finish());
R('lobby/HD_GetLikeJwmCount', () => new PBWriter().int64Force(1, 100).finish());
R('chat/HD_GetChats', () => new PBWriter().stringForce(2, '').finish());
R('mail/HD_GetMails', () => Buffer.alloc(0));

// ======================= DISPATCH =======================
const RPC_RE = /^([^/]+)\/([A-Za-z0-9_]+)\/(\d+)$/;

function handleRpc(topic, payload) {
    const m = RPC_RE.exec(topic);
    if (!m) {
        log('  [ONE-WAY] ' + topic + ' -> khong tra loi (dung)');
        return null;
    }
    const route = (m[1] + '/' + m[2]).toLowerCase();
    const msgId = Number(m[3]);
    if (msgId === 0) {
        log('  [ONE-WAY/0] ' + topic + ' -> khong tra loi (msgId=0)');
        return null;
    }
    const acc = curAcc();
    const fn = HANDLERS[route];

    let inner;
    let isUnknown = false;
    if (fn) {
        try {
            inner = fn(payload, acc);
            if (inner instanceof PBWriter) inner = inner.finish();
            if (!Buffer.isBuffer(inner)) inner = Buffer.alloc(0);
        } catch (e) {
            log('  [ERR] handler ' + route + ': ' + e.message + ' | ' + (e.stack || '').split('\n')[1]);
            inner = Buffer.alloc(0);
        }
    } else {
        isUnknown = true;
        log('  [UNKNOWN] ' + route + ' (chua co handler) req=' + hex(payload));
        inner = Buffer.alloc(0);
    }

    return {
        payload: new PBWriter().bytesForce(1, inner).finish(),
        isUnknown: isUnknown,
        route: route
    };
}

// ======================= MQTT =======================
function encodeVarint(num) {
    const out = [];
    do {
        let d = num % 128;
        num = Math.floor(num / 128);
        if (num > 0) d |= 128;
        out.push(d);
    } while (num > 0);
    return Buffer.from(out);
}
function decodeVarint(buf, offset) {
    let mult = 1, val = 0, byte;
    do {
        if (offset >= buf.length) return null;
        byte = buf[offset++];
        val += (byte & 127) * mult;
        mult *= 128;
    } while ((byte & 128) !== 0);
    return { value: val, offset };
}
function buildMqttPublish(topic, payload) {
    const t = Buffer.from(topic, 'utf8');
    const body = Buffer.concat([
        Buffer.from([(t.length >> 8) & 0xFF, t.length & 0xFF]), t, payload
    ]);
    return Buffer.concat([Buffer.from([0x30]), encodeVarint(body.length), body]);
}

function onMqttPacket(buf, sendFn, state) {
    if (!buf || buf.length < 2) return;
    const type = (buf[0] >> 4) & 0x0F;

    if (type === 1) {                    // CONNECT
        sendFn(Buffer.from([0x20, 0x02, 0x00, 0x00]));
        return;
    }
    if (type === 8) {                    // SUBSCRIBE
        const v = decodeVarint(buf, 1); if (!v) return;
        let pos = v.offset;
        const idHi = buf[pos++], idLo = buf[pos++];
        let count = 0;
        while (pos + 2 <= buf.length) {
            const tLen = (buf[pos] << 8) | buf[pos + 1];
            const topic = buf.slice(pos + 2, pos + 2 + tLen).toString('utf8');
            log('  [SUB] ' + topic);
            pos += 2 + tLen + 1;
            count++;
        }
        const resp = [0x90, 2 + count, idHi, idLo];
        for (let i = 0; i < count; i++) resp.push(0x00);
        sendFn(Buffer.from(resp));
        return;
    }
    if (type === 3) {                    // PUBLISH
        const qos = (buf[0] >> 1) & 0x03;
        const v = decodeVarint(buf, 1); if (!v) return;
        let pos = v.offset;
        const tLen = (buf[pos] << 8) | buf[pos + 1];
        pos += 2;
        const topic = buf.slice(pos, pos + tLen).toString('utf8');
        pos += tLen;
        if (qos > 0) {
            const idHi = buf[pos++], idLo = buf[pos++];
            sendFn(Buffer.from([0x40, 0x02, idHi, idLo]));
        }
        const payload = buf.slice(pos);
        log('[REQ] ' + topic + ' (' + payload.length + 'B) ' + hex(payload, 48));

        if (topic.indexOf('mod/') === 0) { handleModTopic(topic); return; }

        const res = handleRpc(topic, payload);
        if (res && res.payload) {
            if (res.isUnknown && UNKNOWN_DELAY > 0) {
                const now = Date.now();
                if (!state._dbgLastTs || now - state._dbgLastTs > 5000) state._dbgDelay = 0;
                state._dbgLastTs = now;
                const wait = state._dbgDelay;
                state._dbgDelay += UNKNOWN_DELAY;
                log('  [UNKNOWN-DELAY] ' + res.route + ' -> tra loi sau ' + wait + 'ms');
                setTimeout(() => {
                    if (state.destroyed) return;
                    log('  [RES-DELAY] ' + topic + ' (' + res.payload.length + 'B) ' + hex(res.payload, 64));
                    sendFn(buildMqttPublish(topic, res.payload));
                }, wait);
            } else {
                log('  [RES] ' + topic + ' (' + res.payload.length + 'B) ' + hex(res.payload, 64));
                sendFn(buildMqttPublish(topic, res.payload));
            }
        }
        return;
    }
    if (type === 12) {                   // PINGREQ
        sendFn(Buffer.from([0xD0, 0x00]));
        return;
    }
    if (type === 6) {                    // PUBREL
        const h = buf[2], l = buf[3];
        sendFn(Buffer.from([0x70, 0x02, h, l]));
        return;
    }
}

function handleModTopic(topic) {
    log('[MOD] ' + topic);
}

// ======================= MOD HTTP API =======================
function jsonResp(sock, obj) {
    const body = JSON.stringify(obj);
    const head =
        'HTTP/1.1 200 OK\r\n' +
        'Content-Type: application/json; charset=utf-8\r\n' +
        'Access-Control-Allow-Origin: *\r\n' +
        'Content-Length: ' + Buffer.byteLength(body) + '\r\n' +
        'Connection: close\r\n\r\n';
    try { sock.write(head + body); sock.end(); } catch (e) {}
}

function handleHttp(reqText, sock, bodyText) {
    const first = reqText.split('\r\n')[0] || '';
    const m = /^(GET|POST)\s+([^\s]+)/.exec(first);
    const url = m ? m[2] : '/';
    const qIdx = url.indexOf('?');
    const pathname = qIdx >= 0 ? url.slice(0, qIdx) : url;
    const query = {};
    if (qIdx >= 0) {
        for (const kv of url.slice(qIdx + 1).split('&')) {
            const i = kv.indexOf('=');
            if (i > 0) query[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1));
        }
    }
    log('[HTTP] ' + url);

    if (pathname === '/mod/ping') return jsonResp(sock, { ok: true, uid: curAcc().uid });

    /* PING_ROUTE_OK */
    if (pathname === "/ping" || String(pathname).startsWith("/ping?")) {
      const body = "ok";
      if (typeof res !== "undefined" && res.writeHead) {
        res.writeHead(200, {"Content-Type":"text/plain"}); res.end(body); return;
      }
      if (typeof socket !== "undefined" && socket.write) {
        socket.write("HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 2\r\nConnection: close\r\n\r\nok");
        socket.end(); return;
      }
    }
    if (pathname === '/mod/state') {
        const a = curAcc();
        const mMeta = mapMeta(a.sid);
        return jsonResp(sock, {
            ok: true, uid: a.uid, nickname: a.nickname, sid: Number(a.sid),
            mapSize: { w: mMeta.w, h: mMeta.h }, mainCityIndex: a.mainCityIndex,
            res: a.res, currentUid: DB.currentUid,
            accounts: Object.values(DB.accounts).map(x => ({
                uid: x.uid, nickname: x.nickname, gold: x.res.gold, sid: Number(x.sid)
            }))
        });
    }

    if (pathname === '/mod/maps') {
        return jsonResp(sock, {
            ok: true,
            defaultSid: DEFAULT_SID,
            currentSid: Number(curAcc().sid),
            worlds: WORLDS,
            maps: MAP_ROUNDS_AVAILABLE.map(sid => ({
                sid: sid, w: MAPS[sid].w, h: MAPS[sid].h,
                cells: MAPS[sid].w * MAPS[sid].h,
                mainCityIndex: MAPS[sid].mainCity,
                name: MAPS[sid].name,
                playable: isWorldSid(sid),
                note: isWorldSid(sid) ? 'dung duoc'
                    : 'map tan thu - client crash "Child of null" neu ep tai khoan vao day'
            }))
        });
    }

    if (pathname === '/mod/setmap') {
        const sid = parseInt(query.sid, 10);
        if (!isWorldSid(sid)) {
            return jsonResp(sock, {
                ok: false,
                error: isValidSid(sid)
                    ? 'sid ' + sid + ' la map tan thu (50x50): client se crash "Child of null", khong dung duoc'
                    : 'sid khong co ban do trong APK',
                available: WORLDS
            });
        }
        const a = (query.uid && DB.accounts[query.uid]) ? DB.accounts[query.uid] : curAcc();
        a.sid = Number(sid);
        a.mainCityIndex = centerOf(sid);
        a.sidFixed = true;
        ensureDefaultBuilds(a);
        saveDB();
        log('[MOD] setmap uid=' + a.uid + ' -> sid=' + sid + ' (' +
            MAPS[sid].w + 'x' + MAPS[sid].h + ', mainCity=' + a.mainCityIndex + ')');
        return jsonResp(sock, {
            ok: true, uid: a.uid, sid: Number(a.sid),
            mapSize: { w: MAPS[sid].w, h: MAPS[sid].h },
            mainCityIndex: a.mainCityIndex,
            note: 'Tat han game roi mo lai de tai lai ban do'
        });
    }

    if (pathname === '/mod/setRes') {
        const a = curAcc();
        const val = Math.min(Math.max(parseInt(query.val || String(MAX_RES), 10) || 0, 0), MAX_RES);
        const kind = query.kind || 'all';
        if (kind === 'all') { for (const k of RES_KEYS) a.res[k] = val; }
        else if (a.res[kind] !== undefined) a.res[kind] = val;
        else if (kind === 'stamina') a.res.stamina = val;
        saveDB();
        log('[MOD] setRes ' + kind + ' = ' + val);
        if (PUSH_ON_SET) pushPlayerInfo();
        return jsonResp(sock, { ok: true, kind: kind, val: val, res: a.res });
    }

    if (pathname === '/mod/newAccount') {
        const uid = String(Date.now()).slice(-10);
        const wantSid = query.sid !== undefined ? parseInt(query.sid, 10) : null;
        const acc = newAccount(uid, query.name || '', wantSid);
        DB.accounts[uid] = acc;
        DB.currentUid = uid;
        saveDB();
        log('[MOD] newAccount uid=' + uid + ' sid=' + acc.sid);
        return jsonResp(sock, { ok: true, uid: uid, sid: acc.sid, mainCityIndex: acc.mainCityIndex });
    }

    if (pathname === '/mod/switch') {
        if (query.uid && DB.accounts[query.uid]) {
            DB.currentUid = query.uid;
            saveDB();
            return jsonResp(sock, { ok: true, uid: query.uid, needRelogin: true });
        }
        return jsonResp(sock, { ok: false, error: 'uid not found' });
    }

    if (pathname === '/mod/del') {
        if (query.uid && DB.accounts[query.uid]) {
            delete DB.accounts[query.uid];
            if (DB.currentUid === query.uid) DB.currentUid = Object.keys(DB.accounts)[0] || '';
            if (!DB.currentUid) {
                const acc = newAccount('888888');
                DB.accounts[acc.uid] = acc;
                DB.currentUid = acc.uid;
            }
            saveDB();
            return jsonResp(sock, { ok: true });
        }
        return jsonResp(sock, { ok: false, error: 'uid not found' });
    }

    if (pathname === '/mod/protoDump') {
        const name = (query.name || 'all_protos_new.txt').replace(/[^A-Za-z0-9._-]/g, '');
        const file = path.join(__dirname, name || 'all_protos_new.txt');
        if (query.done === '1') {
            let size = 0;
            try { size = fs.statSync(file).size; } catch (e) {}
            log('[MOD] protoDump hoan tat -> ' + path.basename(file) + ' (' + size + ' bytes)');
            return jsonResp(sock, { ok: true, file: path.basename(file), size: size });
        }
        const i = parseInt(query.i || '0', 10) || 0;
        try {
            if (i === 0) fs.writeFileSync(file, bodyText || '', 'utf8');
            else fs.appendFileSync(file, bodyText || '', 'utf8');
        } catch (e) {
            return jsonResp(sock, { ok: false, error: e.message });
        }
        return jsonResp(sock, { ok: true, i: i });
    }

    if (pathname === '/mod/push') {
        const wsCount = Array.from(sockets).filter(x => x.__wsOpen).length;
        pushPlayerInfo();
        return jsonResp(sock, { ok: true, sockets: wsCount });
    }

    if (pathname === '/mod/log') {
        const n = Math.min(Math.max(parseInt(query.n || '50', 10) || 50, 1), 500);
        let lines = [];
        try {
            const st = fs.statSync(LOG_PATH);
            const start = Math.max(0, st.size - 256 * 1024);
            const buf = Buffer.alloc(st.size - start);
            const fd = fs.openSync(LOG_PATH, 'r');
            fs.readSync(fd, buf, 0, buf.length, start);
            fs.closeSync(fd);
            lines = buf.toString('utf8').trim().split('\n').slice(-n);
        } catch (e) {}
        return jsonResp(sock, { ok: true, lines: lines });
    }

    if (pathname === '/mod/accounts') {
        return jsonResp(sock, {
            ok: true, currentUid: DB.currentUid,
            accounts: Object.values(DB.accounts).map(a => ({
                uid: a.uid, nickname: a.nickname, gold: a.res.gold, ingot: a.res.ingot
            }))
        });
    }
    if (pathname === '/mod/max') {
        const a = curAcc();
        for (const k of RES_KEYS) a.res[k] = MAX_RES;
        a.res.stamina = 9999;
        saveDB();
        log('[MOD] set MAX toan bo tai nguyen');
        return jsonResp(sock, { ok: true, res: a.res });
    }

    return jsonResp(sock, { ok: false, error: 'unknown endpoint', path: pathname });
}

// Push notify dung topic 'game/OnUpdatePlayerInfo' (chu O hoa khop client)
const sockets = new Set();
function pushPlayerInfo() {
    const acc = curAcc();
    const inner = new PBWriter().int32Force(1, 1).msgForce(2, buildUpdateOutPut(acc.res)).finish();
    const payload = new PBWriter().msgForce(1, inner).finish();
    for (const s of sockets) {
        if (s.__wsOpen && s.__sendWS) {
            try {
                s.__sendWS(buildMqttPublish('game/OnUpdatePlayerInfo', payload));
                log('[PUSH] game/OnUpdatePlayerInfo (' + payload.length + 'B)');
            } catch (e) {}
        }
    }
}

function pushAreaBuildUpdate(index, buildRec) {
    // Khong gui goi GAME_ONUPDATEAREAINFO_NOTIFY sai schema gay canh bao [object Object]
}

// ======================= TCP SERVER (WS + HTTP) =======================
const server = net.createServer((socket) => {
    let isWS = false;
    let rx = Buffer.alloc(0);
    let handshakeDone = false;
    sockets.add(socket);

    const sendWS = (buf) => {
        if (socket.destroyed) return;
        let head;
        if (buf.length < 126) head = Buffer.from([0x82, buf.length]);
        else if (buf.length < 65536) head = Buffer.from([0x82, 126, (buf.length >> 8) & 0xFF, buf.length & 0xFF]);
        else {
            head = Buffer.alloc(10);
            head[0] = 0x82; head[1] = 127;
            head.writeBigUInt64BE(BigInt(buf.length), 2);
        }
        try { socket.write(Buffer.concat([head, buf])); } catch (e) {}
    };
    socket.__sendWS = sendWS;

    socket.on('data', (chunk) => {
        rx = Buffer.concat([rx, chunk]);

        if (!isWS && !handshakeDone) {
            const head4 = rx.slice(0, 4).toString('ascii');
            const head5 = rx.slice(0, 5).toString('ascii');
            if (head4 !== 'GET ' && head5 !== 'POST ') return;

            const hEnd = rx.indexOf('\r\n\r\n');
            if (hEnd === -1) return;
            const headerTxt = rx.slice(0, hEnd).toString('utf8');

            if (!/Sec-WebSocket-Key:/i.test(headerTxt)) {
                const clm = /Content-Length:\s*(\d+)/i.exec(headerTxt);
                const need = parseInt(clm ? clm[1] : '0', 10) || 0;
                if (rx.length < hEnd + 4 + need) return;
                const bodyText = need ? rx.slice(hEnd + 4, hEnd + 4 + need).toString('utf8') : '';
                handshakeDone = true;
                handleHttp(headerTxt, socket, bodyText);
                return;
            }

            handshakeDone = true;

            const key = /Sec-WebSocket-Key:\s*(.+)\r\n/i.exec(headerTxt)[1].trim();
            const accept = crypto.createHash('sha1')
                .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
                .digest('base64');
            const proto = /Sec-WebSocket-Protocol:\s*([^\r\n,]+)/i.exec(headerTxt);
            let h = 'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' +
                    'Sec-WebSocket-Accept: ' + accept + '\r\n';
            if (proto) h += 'Sec-WebSocket-Protocol: ' + proto[1].trim() + '\r\n';
            h += '\r\n';
            socket.write(h);
            rx = rx.slice(hEnd + 4);
            isWS = true;
            socket.__wsOpen = true;
            log('[WS] ket noi tu ' + socket.remoteAddress + ':' + socket.remotePort);
        }

        if (!isWS || !handshakeDone) return;

        while (rx.length >= 2) {
            const opcode = rx[0] & 0x0F;
            const masked = (rx[1] & 0x80) !== 0;
            let len = rx[1] & 0x7F;
            let off = 2;
            if (len === 126) { if (rx.length < 4) return; len = rx.readUInt16BE(2); off = 4; }
            else if (len === 127) { if (rx.length < 10) return; len = Number(rx.readBigUInt64BE(2)); off = 10; }
            const total = off + (masked ? 4 : 0) + len;
            if (rx.length < total) return;

            let payload;
            if (masked) {
                const mask = rx.slice(off, off + 4);
                off += 4;
                payload = Buffer.alloc(len);
                for (let i = 0; i < len; i++) payload[i] = rx[off + i] ^ mask[i % 4];
            } else {
                payload = rx.slice(off, off + len);
            }
            rx = rx.slice(total);

            if (opcode === 8) { try { socket.end(); } catch (e) {} return; }
            if (opcode === 9) {
                const p = Buffer.concat([Buffer.from([0x8A, payload.length]), payload]);
                try { socket.write(p); } catch (e) {}
                continue;
            }
            if (opcode === 10) continue;
            if (opcode === 1 || opcode === 2) {
                try { onMqttPacket(payload, sendWS, socket); }
                catch (e) { log('[ERR] packet: ' + e.message); }
            }
        }
    });

    socket.on('close', () => {
        sockets.delete(socket);
        if (isWS) log('[WS] dong ket noi');
    });
    socket.on('error', (e) => { sockets.delete(socket); log('[WS] loi: ' + e.message); });
});

server.on('error', (e) => {
    try { process.stdout.write('[FATAL] server error: ' + (e && e.code) + ' - ' + (e && e.message) + '\n'); } catch (x) {}
    if (e && e.code === 'EADDRINUSE') {
        try {
            process.stdout.write('[FATAL] Cong ' + PORT + ' dang bi chiem.\n' +
                '  -> Tat app/cua so server khac roi chay lai, hoac doi cong: PORT=3654 node local_server.js\n');
        } catch (x) {}
        process.exit(1);
    }
});

process.on('unhandledRejection', (r) => {
    try { log('[WARN] unhandledRejection: ' + (r && r.message ? r.message : r)); } catch (e) {}
});

initUpstashDB();
server.listen(PORT, '0.0.0.0', () => {
    const a = curAcc();
    log('==============================================');
    log(' LOCAL_SERVER v2.9 san sang - cong ' + PORT);
    log(' uid: ' + a.uid + ' | tai khoan: ' + Object.keys(DB.accounts).length +
        ' | handlers: ' + Object.keys(HANDLERS).length + ' | tuong: ' + ALL_PORTRAYAL_IDS.length);
    log(' Dang choi: sid ' + a.sid + ' (' + mapMeta(a.sid).w + 'x' + mapMeta(a.sid).h +
        ') | mainCity ' + a.mainCityIndex + ' | builds: ' + a.builds.length);
    log(' PUSH_ON_SET=' + (PUSH_ON_SET ? '1' : '0') +
        ' | UNKNOWN_DELAY=' + UNKNOWN_DELAY + 'ms | DEBUG=' + (DEBUG ? '1' : '0'));
    log('==============================================');
});

process.on('uncaughtException', (e) => {
    try { log('[FATAL] ' + (e && e.message ? e.message : e)); } catch (x) {}
});