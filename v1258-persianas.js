
/* === V12.8.3 • PERSIANAS AMORIM + HORIZONTAL 25MM REQUINTE === */
(function(){
  const MODELS=['ROLÔ','ROMANA','ROLÔ SEM BANDÔ','ROLÔ COM BANDÔ','HORIZONTAL 25MM'];
  const REQUINTE_PROMO_2026=[{"item":2,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN DOHA 3%","color":"WHITE","maxWidthM":2.95,"cost":123.0},{"item":2,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN DOHA 3%","color":"GREY","maxWidthM":2.95,"cost":123.0},{"item":2,"model":"ROLÔ COM BANDÔ","collection":"SCREEN DOHA 3%","color":"WHITE","maxWidthM":2.95,"cost":148.0},{"item":2,"model":"ROLÔ COM BANDÔ","collection":"SCREEN DOHA 3%","color":"GREY","maxWidthM":2.95,"cost":148.0},{"item":2,"model":"ROMANA","collection":"SCREEN DOHA 3%","color":"WHITE","maxWidthM":2.95,"cost":168.0},{"item":2,"model":"ROMANA","collection":"SCREEN DOHA 3%","color":"GREY","maxWidthM":2.95,"cost":168.0},{"item":3,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN DH 5%","color":"BRANCO","maxWidthM":2.5,"cost":130.0},{"item":3,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN DH 5%","color":"BEGE","maxWidthM":2.5,"cost":130.0},{"item":3,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN DH 5%","color":"CINZA","maxWidthM":2.5,"cost":130.0},{"item":3,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN DH 5%","color":"PRETO","maxWidthM":2.5,"cost":130.0},{"item":3,"model":"ROLÔ COM BANDÔ","collection":"SCREEN DH 5%","color":"BRANCO","maxWidthM":2.5,"cost":150.0},{"item":3,"model":"ROLÔ COM BANDÔ","collection":"SCREEN DH 5%","color":"BEGE","maxWidthM":2.5,"cost":150.0},{"item":3,"model":"ROLÔ COM BANDÔ","collection":"SCREEN DH 5%","color":"CINZA","maxWidthM":2.5,"cost":150.0},{"item":3,"model":"ROLÔ COM BANDÔ","collection":"SCREEN DH 5%","color":"PRETO","maxWidthM":2.5,"cost":150.0},{"item":3,"model":"ROMANA","collection":"SCREEN DH 5%","color":"BRANCO","maxWidthM":2.5,"cost":162.0},{"item":3,"model":"ROMANA","collection":"SCREEN DH 5%","color":"BEGE","maxWidthM":2.5,"cost":162.0},{"item":3,"model":"ROMANA","collection":"SCREEN DH 5%","color":"CINZA","maxWidthM":2.5,"cost":162.0},{"item":3,"model":"ROMANA","collection":"SCREEN DH 5%","color":"PRETO","maxWidthM":2.5,"cost":162.0},{"item":4,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN DH 3%","color":"BRANCO","maxWidthM":2.5,"cost":138.0},{"item":4,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN DH 3%","color":"BEGE","maxWidthM":2.5,"cost":138.0},{"item":4,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN DH 3%","color":"CINZA","maxWidthM":2.5,"cost":138.0},{"item":4,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN DH 3%","color":"PRETO","maxWidthM":2.5,"cost":138.0},{"item":4,"model":"ROLÔ COM BANDÔ","collection":"SCREEN DH 3%","color":"BRANCO","maxWidthM":2.5,"cost":159.0},{"item":4,"model":"ROLÔ COM BANDÔ","collection":"SCREEN DH 3%","color":"BEGE","maxWidthM":2.5,"cost":159.0},{"item":4,"model":"ROLÔ COM BANDÔ","collection":"SCREEN DH 3%","color":"CINZA","maxWidthM":2.5,"cost":159.0},{"item":4,"model":"ROLÔ COM BANDÔ","collection":"SCREEN DH 3%","color":"PRETO","maxWidthM":2.5,"cost":159.0},{"item":4,"model":"ROMANA","collection":"SCREEN DH 3%","color":"BRANCO","maxWidthM":2.5,"cost":169.0},{"item":4,"model":"ROMANA","collection":"SCREEN DH 3%","color":"BEGE","maxWidthM":2.5,"cost":169.0},{"item":4,"model":"ROMANA","collection":"SCREEN DH 3%","color":"CINZA","maxWidthM":2.5,"cost":169.0},{"item":4,"model":"ROMANA","collection":"SCREEN DH 3%","color":"PRETO","maxWidthM":2.5,"cost":169.0},{"item":5,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN DH 1%","color":"BRANCO","maxWidthM":2.5,"cost":152.0},{"item":5,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN DH 1%","color":"BEGE","maxWidthM":2.5,"cost":152.0},{"item":5,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN DH 1%","color":"CINZA","maxWidthM":2.5,"cost":152.0},{"item":5,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN DH 1%","color":"PRETO","maxWidthM":2.5,"cost":152.0},{"item":5,"model":"ROLÔ COM BANDÔ","collection":"SCREEN DH 1%","color":"BRANCO","maxWidthM":2.5,"cost":169.0},{"item":5,"model":"ROLÔ COM BANDÔ","collection":"SCREEN DH 1%","color":"BEGE","maxWidthM":2.5,"cost":169.0},{"item":5,"model":"ROLÔ COM BANDÔ","collection":"SCREEN DH 1%","color":"CINZA","maxWidthM":2.5,"cost":169.0},{"item":5,"model":"ROLÔ COM BANDÔ","collection":"SCREEN DH 1%","color":"PRETO","maxWidthM":2.5,"cost":169.0},{"item":6,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION LIGHT 5%","color":"WHITE","maxWidthM":2.5,"cost":112.32},{"item":6,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION LIGHT 5%","color":"BEIGE","maxWidthM":2.5,"cost":112.32},{"item":6,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION LIGHT 5%","color":"IVORY","maxWidthM":2.5,"cost":112.32},{"item":6,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION LIGHT 5%","color":"WHITE","maxWidthM":2.5,"cost":140.4},{"item":6,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION LIGHT 5%","color":"BEIGE","maxWidthM":2.5,"cost":140.4},{"item":6,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION LIGHT 5%","color":"IVORY","maxWidthM":2.5,"cost":140.4},{"item":6,"model":"ROMANA","collection":"SCREEN ORION LIGHT 5%","color":"WHITE","maxWidthM":2.5,"cost":155.0},{"item":6,"model":"ROMANA","collection":"SCREEN ORION LIGHT 5%","color":"BEIGE","maxWidthM":2.5,"cost":155.0},{"item":6,"model":"ROMANA","collection":"SCREEN ORION LIGHT 5%","color":"IVORY","maxWidthM":2.5,"cost":155.0},{"item":7,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION 5%","color":"BOURBON","maxWidthM":2.5,"cost":120.0},{"item":7,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION 5%","color":"ASH MESCLA","maxWidthM":2.5,"cost":120.0},{"item":7,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION 5%","color":"IVORY MESCLA","maxWidthM":2.5,"cost":120.0},{"item":7,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION 5%","color":"GREY MESCLA","maxWidthM":2.5,"cost":120.0},{"item":7,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION 5%","color":"BOURBON","maxWidthM":2.5,"cost":146.5},{"item":7,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION 5%","color":"ASH MESCLA","maxWidthM":2.5,"cost":146.5},{"item":7,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION 5%","color":"IVORY MESCLA","maxWidthM":2.5,"cost":146.5},{"item":7,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION 5%","color":"GREY MESCLA","maxWidthM":2.5,"cost":146.5},{"item":7,"model":"ROMANA","collection":"SCREEN ORION 5%","color":"BOURBON","maxWidthM":2.5,"cost":161.5},{"item":7,"model":"ROMANA","collection":"SCREEN ORION 5%","color":"ASH MESCLA","maxWidthM":2.5,"cost":161.5},{"item":7,"model":"ROMANA","collection":"SCREEN ORION 5%","color":"IVORY MESCLA","maxWidthM":2.5,"cost":161.5},{"item":7,"model":"ROMANA","collection":"SCREEN ORION 5%","color":"GREY MESCLA","maxWidthM":2.5,"cost":161.5},{"item":8,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION 3%","color":"BOURBOUN","maxWidthM":2.5,"cost":126.0},{"item":8,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION 3%","color":"IVORY","maxWidthM":2.5,"cost":126.0},{"item":8,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION 3%","color":"ASH","maxWidthM":2.5,"cost":126.0},{"item":8,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION 3%","color":"MUSHROOM","maxWidthM":2.5,"cost":126.0},{"item":8,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION 3%","color":"BROWN","maxWidthM":2.5,"cost":126.0},{"item":8,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION 3%","color":"BOURBOUN","maxWidthM":2.5,"cost":149.5},{"item":8,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION 3%","color":"IVORY","maxWidthM":2.5,"cost":149.5},{"item":8,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION 3%","color":"ASH","maxWidthM":2.5,"cost":149.5},{"item":8,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION 3%","color":"MUSHROOM","maxWidthM":2.5,"cost":149.5},{"item":8,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION 3%","color":"BROWN","maxWidthM":2.5,"cost":149.5},{"item":8,"model":"ROMANA","collection":"SCREEN ORION 3%","color":"BOURBOUN","maxWidthM":2.5,"cost":169.0},{"item":8,"model":"ROMANA","collection":"SCREEN ORION 3%","color":"IVORY","maxWidthM":2.5,"cost":169.0},{"item":8,"model":"ROMANA","collection":"SCREEN ORION 3%","color":"ASH","maxWidthM":2.5,"cost":169.0},{"item":8,"model":"ROMANA","collection":"SCREEN ORION 3%","color":"MUSHROOM","maxWidthM":2.5,"cost":169.0},{"item":8,"model":"ROMANA","collection":"SCREEN ORION 3%","color":"BROWN","maxWidthM":2.5,"cost":169.0},{"item":9,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION 1%","color":"IVORY DUO","maxWidthM":2.5,"cost":149.0},{"item":9,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION 1%","color":"TITANIO DUO","maxWidthM":2.5,"cost":149.0},{"item":9,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION 1%","color":"IVORY DUO","maxWidthM":2.5,"cost":173.0},{"item":9,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION 1%","color":"TITANIO DUO","maxWidthM":2.5,"cost":173.0},{"item":10,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION 0.5%","color":"WHITE","maxWidthM":2.5,"cost":142.0},{"item":10,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION 0.5%","color":"TITANIO","maxWidthM":2.5,"cost":142.0},{"item":10,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION 0.5%","color":"BLACK","maxWidthM":2.5,"cost":142.0},{"item":10,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION 0.5%","color":"GREY MESCLA","maxWidthM":2.5,"cost":142.0},{"item":10,"model":"ROLÔ SEM BANDÔ","collection":"SCREEN ORION 0.5%","color":"ASH MESCLA","maxWidthM":2.5,"cost":142.0},{"item":10,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION 0.5%","color":"WHITE","maxWidthM":2.5,"cost":165.0},{"item":10,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION 0.5%","color":"TITANIO","maxWidthM":2.5,"cost":165.0},{"item":10,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION 0.5%","color":"BLACK","maxWidthM":2.5,"cost":165.0},{"item":10,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION 0.5%","color":"GREY MESCLA","maxWidthM":2.5,"cost":165.0},{"item":10,"model":"ROLÔ COM BANDÔ","collection":"SCREEN ORION 0.5%","color":"ASH MESCLA","maxWidthM":2.5,"cost":165.0},{"item":11,"model":"ROLÔ SEM BANDÔ","collection":"STRIPE","color":"RAMI PALHA","maxWidthM":2.2,"cost":166.4},{"item":11,"model":"ROLÔ SEM BANDÔ","collection":"STRIPE","color":"PRETO","maxWidthM":2.2,"cost":166.4},{"item":11,"model":"ROLÔ SEM BANDÔ","collection":"STRIPE","color":"BRANCO","maxWidthM":2.2,"cost":166.4},{"item":11,"model":"ROLÔ SEM BANDÔ","collection":"STRIPE","color":"CINZA","maxWidthM":2.2,"cost":166.4},{"item":11,"model":"ROLÔ COM BANDÔ","collection":"STRIPE","color":"RAMI PALHA","maxWidthM":2.2,"cost":190.32},{"item":11,"model":"ROLÔ COM BANDÔ","collection":"STRIPE","color":"PRETO","maxWidthM":2.2,"cost":190.32},{"item":11,"model":"ROLÔ COM BANDÔ","collection":"STRIPE","color":"BRANCO","maxWidthM":2.2,"cost":190.32},{"item":11,"model":"ROLÔ COM BANDÔ","collection":"STRIPE","color":"CINZA","maxWidthM":2.2,"cost":190.32},{"item":12,"model":"ROLÔ SEM BANDÔ","collection":"MADRID PRESTIGE BLACK OUT","color":"WHITE NEVE","maxWidthM":1.95,"cost":151.84},{"item":12,"model":"ROLÔ SEM BANDÔ","collection":"MADRID PRESTIGE BLACK OUT","color":"WHITE","maxWidthM":1.95,"cost":151.84},{"item":12,"model":"ROLÔ SEM BANDÔ","collection":"MADRID PRESTIGE BLACK OUT","color":"CREAM","maxWidthM":1.95,"cost":151.84},{"item":12,"model":"ROLÔ SEM BANDÔ","collection":"MADRID PRESTIGE BLACK OUT","color":"SANDO","maxWidthM":1.95,"cost":151.84},{"item":12,"model":"ROLÔ SEM BANDÔ","collection":"MADRID PRESTIGE BLACK OUT","color":"GREY","maxWidthM":1.95,"cost":151.84},{"item":12,"model":"ROLÔ COM BANDÔ","collection":"MADRID PRESTIGE BLACK OUT","color":"WHITE NEVE","maxWidthM":1.95,"cost":177.68},{"item":12,"model":"ROLÔ COM BANDÔ","collection":"MADRID PRESTIGE BLACK OUT","color":"WHITE","maxWidthM":1.95,"cost":177.68},{"item":12,"model":"ROLÔ COM BANDÔ","collection":"MADRID PRESTIGE BLACK OUT","color":"CREAM","maxWidthM":1.95,"cost":177.68},{"item":12,"model":"ROLÔ COM BANDÔ","collection":"MADRID PRESTIGE BLACK OUT","color":"SANDO","maxWidthM":1.95,"cost":177.68},{"item":12,"model":"ROLÔ COM BANDÔ","collection":"MADRID PRESTIGE BLACK OUT","color":"GREY","maxWidthM":1.95,"cost":177.68},{"item":12,"model":"ROMANA","collection":"MADRID PRESTIGE BLACK OUT","color":"WHITE NEVE","maxWidthM":1.95,"cost":200.41},{"item":12,"model":"ROMANA","collection":"MADRID PRESTIGE BLACK OUT","color":"WHITE","maxWidthM":1.95,"cost":200.41},{"item":12,"model":"ROMANA","collection":"MADRID PRESTIGE BLACK OUT","color":"CREAM","maxWidthM":1.95,"cost":200.41},{"item":12,"model":"ROMANA","collection":"MADRID PRESTIGE BLACK OUT","color":"SANDO","maxWidthM":1.95,"cost":200.41},{"item":12,"model":"ROMANA","collection":"MADRID PRESTIGE BLACK OUT","color":"GREY","maxWidthM":1.95,"cost":200.41},{"item":13,"model":"ROLÔ SEM BANDÔ","collection":"TJ 2606 BK","color":"NATURAL","maxWidthM":1.95,"cost":159.12},{"item":13,"model":"ROLÔ COM BANDÔ","collection":"TJ 2606 BK","color":"NATURAL","maxWidthM":1.95,"cost":195.31},{"item":13,"model":"ROMANA","collection":"TJ 2606 BK","color":"NATURAL","maxWidthM":1.95,"cost":197.96},{"item":14,"model":"ROLÔ SEM BANDÔ","collection":"DUNA BLACKOUT","color":"WHITE","maxWidthM":2.35,"cost":146.8},{"item":14,"model":"ROLÔ SEM BANDÔ","collection":"DUNA BLACKOUT","color":"ICE","maxWidthM":2.35,"cost":146.8},{"item":14,"model":"ROLÔ SEM BANDÔ","collection":"DUNA BLACKOUT","color":"NATURAL","maxWidthM":2.35,"cost":146.8},{"item":14,"model":"ROLÔ SEM BANDÔ","collection":"DUNA BLACKOUT","color":"IVORY","maxWidthM":2.35,"cost":146.8},{"item":14,"model":"ROLÔ SEM BANDÔ","collection":"DUNA BLACKOUT","color":"BROWN","maxWidthM":2.35,"cost":146.8},{"item":14,"model":"ROLÔ COM BANDÔ","collection":"DUNA BLACKOUT","color":"WHITE","maxWidthM":2.35,"cost":170.35},{"item":14,"model":"ROLÔ COM BANDÔ","collection":"DUNA BLACKOUT","color":"ICE","maxWidthM":2.35,"cost":170.35},{"item":14,"model":"ROLÔ COM BANDÔ","collection":"DUNA BLACKOUT","color":"NATURAL","maxWidthM":2.35,"cost":170.35},{"item":14,"model":"ROLÔ COM BANDÔ","collection":"DUNA BLACKOUT","color":"IVORY","maxWidthM":2.35,"cost":170.35},{"item":14,"model":"ROLÔ COM BANDÔ","collection":"DUNA BLACKOUT","color":"BROWN","maxWidthM":2.35,"cost":170.35},{"item":14,"model":"ROMANA","collection":"DUNA BLACKOUT","color":"WHITE","maxWidthM":2.35,"cost":190.79},{"item":14,"model":"ROMANA","collection":"DUNA BLACKOUT","color":"ICE","maxWidthM":2.35,"cost":190.79},{"item":14,"model":"ROMANA","collection":"DUNA BLACKOUT","color":"NATURAL","maxWidthM":2.35,"cost":190.79},{"item":14,"model":"ROMANA","collection":"DUNA BLACKOUT","color":"IVORY","maxWidthM":2.35,"cost":190.79},{"item":14,"model":"ROMANA","collection":"DUNA BLACKOUT","color":"BROWN","maxWidthM":2.35,"cost":190.79},{"item":15,"model":"ROLÔ SEM BANDÔ","collection":"NAPOLES BLACK OUT","color":"TODAS AS CORES","maxWidthM":2.35,"cost":153.71},{"item":15,"model":"ROLÔ COM BANDÔ","collection":"NAPOLES BLACK OUT","color":"TODAS AS CORES","maxWidthM":2.35,"cost":180.44},{"item":15,"model":"ROMANA","collection":"NAPOLES BLACK OUT","color":"TODAS AS CORES","maxWidthM":2.35,"cost":192.5},{"item":16,"model":"ROLÔ SEM BANDÔ","collection":"VANCOUVER BLACK OUT","color":"BRANCO","maxWidthM":2.45,"cost":145.6},{"item":16,"model":"ROLÔ SEM BANDÔ","collection":"VANCOUVER BLACK OUT","color":"BEGE","maxWidthM":2.45,"cost":145.6},{"item":16,"model":"ROLÔ SEM BANDÔ","collection":"VANCOUVER BLACK OUT","color":"CINZA","maxWidthM":2.45,"cost":145.6},{"item":16,"model":"ROLÔ SEM BANDÔ","collection":"VANCOUVER BLACK OUT","color":"CHUMBO","maxWidthM":2.45,"cost":145.6},{"item":16,"model":"ROLÔ SEM BANDÔ","collection":"VANCOUVER BLACK OUT","color":"PRETO","maxWidthM":2.45,"cost":145.6},{"item":16,"model":"ROLÔ COM BANDÔ","collection":"VANCOUVER BLACK OUT","color":"BRANCO","maxWidthM":2.45,"cost":172.64},{"item":16,"model":"ROLÔ COM BANDÔ","collection":"VANCOUVER BLACK OUT","color":"BEGE","maxWidthM":2.45,"cost":172.64},{"item":16,"model":"ROLÔ COM BANDÔ","collection":"VANCOUVER BLACK OUT","color":"CINZA","maxWidthM":2.45,"cost":172.64},{"item":16,"model":"ROLÔ COM BANDÔ","collection":"VANCOUVER BLACK OUT","color":"CHUMBO","maxWidthM":2.45,"cost":172.64},{"item":16,"model":"ROLÔ COM BANDÔ","collection":"VANCOUVER BLACK OUT","color":"PRETO","maxWidthM":2.45,"cost":172.64},{"item":16,"model":"ROMANA","collection":"VANCOUVER BLACK OUT","color":"BRANCO","maxWidthM":2.45,"cost":182.0},{"item":16,"model":"ROMANA","collection":"VANCOUVER BLACK OUT","color":"BEGE","maxWidthM":2.45,"cost":182.0},{"item":16,"model":"ROMANA","collection":"VANCOUVER BLACK OUT","color":"CINZA","maxWidthM":2.45,"cost":182.0},{"item":16,"model":"ROMANA","collection":"VANCOUVER BLACK OUT","color":"CHUMBO","maxWidthM":2.45,"cost":182.0},{"item":16,"model":"ROMANA","collection":"VANCOUVER BLACK OUT","color":"PRETO","maxWidthM":2.45,"cost":182.0},{"item":17,"model":"ROLÔ SEM BANDÔ","collection":"TRANSLUCIDO AM 2861","color":"NATURAL","maxWidthM":1.95,"cost":128.7},{"item":17,"model":"ROLÔ SEM BANDÔ","collection":"TRANSLUCIDO AM 2861","color":"BRANCO","maxWidthM":1.95,"cost":128.7},{"item":17,"model":"ROLÔ COM BANDÔ","collection":"TRANSLUCIDO AM 2861","color":"NATURAL","maxWidthM":1.95,"cost":148.98},{"item":17,"model":"ROLÔ COM BANDÔ","collection":"TRANSLUCIDO AM 2861","color":"BRANCO","maxWidthM":1.95,"cost":148.98},{"item":17,"model":"ROMANA","collection":"TRANSLUCIDO AM 2861","color":"NATURAL","maxWidthM":1.95,"cost":164.48},{"item":17,"model":"ROMANA","collection":"TRANSLUCIDO AM 2861","color":"BRANCO","maxWidthM":1.95,"cost":164.48},{"item":20,"model":"ROLÔ SEM BANDÔ","collection":"NOBLETE","color":"IVORY","maxWidthM":2.6,"cost":154.0},{"item":20,"model":"ROLÔ COM BANDÔ","collection":"NOBLETE","color":"IVORY","maxWidthM":2.6,"cost":182.0},{"item":21,"model":"ROLÔ SEM BANDÔ","collection":"MINI NOBLETE PROMOCIONAL","color":"CREME","maxWidthM":2.6,"cost":154.0},{"item":21,"model":"ROLÔ COM BANDÔ","collection":"MINI NOBLETE PROMOCIONAL","color":"CREME","maxWidthM":2.6,"cost":182.0},{"item":22,"model":"ROLÔ SEM BANDÔ","collection":"STRIPE NOBLETE","color":"PURPLE","maxWidthM":2.7,"cost":126.88},{"item":22,"model":"ROLÔ COM BANDÔ","collection":"STRIPE NOBLETE","color":"PURPLE","maxWidthM":2.7,"cost":144.35},{"item":23,"model":"ROLÔ SEM BANDÔ","collection":"URBAN PROMOCIONAL","color":"BROWN","maxWidthM":2.75,"cost":85.28},{"item":23,"model":"ROLÔ SEM BANDÔ","collection":"URBAN PROMOCIONAL","color":"BLACK","maxWidthM":2.75,"cost":85.28},{"item":23,"model":"ROLÔ COM BANDÔ","collection":"URBAN PROMOCIONAL","color":"BROWN","maxWidthM":2.75,"cost":96.2},{"item":23,"model":"ROLÔ COM BANDÔ","collection":"URBAN PROMOCIONAL","color":"BLACK","maxWidthM":2.75,"cost":96.2},{"item":23,"model":"ROMANA","collection":"URBAN PROMOCIONAL","color":"BROWN","maxWidthM":2.75,"cost":109.72},{"item":23,"model":"ROMANA","collection":"URBAN PROMOCIONAL","color":"BLACK","maxWidthM":2.75,"cost":109.72},{"item":24,"model":"ROLÔ SEM BANDÔ","collection":"SOFT SHEAR PROMOCIONAL","color":"BEIGE","maxWidthM":2.8,"cost":189.28},{"item":24,"model":"ROLÔ SEM BANDÔ","collection":"SOFT SHEAR PROMOCIONAL","color":"CREME","maxWidthM":2.8,"cost":189.28},{"item":24,"model":"ROLÔ SEM BANDÔ","collection":"SOFT SHEAR PROMOCIONAL","color":"YVORY","maxWidthM":2.8,"cost":189.28},{"item":24,"model":"ROLÔ COM BANDÔ","collection":"SOFT SHEAR PROMOCIONAL","color":"BEIGE","maxWidthM":2.8,"cost":210.08},{"item":24,"model":"ROLÔ COM BANDÔ","collection":"SOFT SHEAR PROMOCIONAL","color":"CREME","maxWidthM":2.8,"cost":210.08},{"item":24,"model":"ROLÔ COM BANDÔ","collection":"SOFT SHEAR PROMOCIONAL","color":"YVORY","maxWidthM":2.8,"cost":210.08},{"item":25,"model":"ROLÔ SEM BANDÔ","collection":"SONATA","color":"WHITE","maxWidthM":2.5,"cost":85.28},{"item":25,"model":"ROLÔ SEM BANDÔ","collection":"SONATA","color":"GREY","maxWidthM":2.5,"cost":85.28},{"item":25,"model":"ROLÔ SEM BANDÔ","collection":"SONATA","color":"GOLD","maxWidthM":2.5,"cost":85.28},{"item":25,"model":"ROLÔ SEM BANDÔ","collection":"SONATA","color":"BROWN","maxWidthM":2.5,"cost":85.28},{"item":25,"model":"ROLÔ COM BANDÔ","collection":"SONATA","color":"WHITE","maxWidthM":2.5,"cost":96.2},{"item":25,"model":"ROLÔ COM BANDÔ","collection":"SONATA","color":"GREY","maxWidthM":2.5,"cost":96.2},{"item":25,"model":"ROLÔ COM BANDÔ","collection":"SONATA","color":"GOLD","maxWidthM":2.5,"cost":96.2},{"item":25,"model":"ROLÔ COM BANDÔ","collection":"SONATA","color":"BROWN","maxWidthM":2.5,"cost":96.2},{"item":25,"model":"ROMANA","collection":"SONATA","color":"WHITE","maxWidthM":2.5,"cost":107.12},{"item":25,"model":"ROMANA","collection":"SONATA","color":"GREY","maxWidthM":2.5,"cost":107.12},{"item":25,"model":"ROMANA","collection":"SONATA","color":"GOLD","maxWidthM":2.5,"cost":107.12},{"item":25,"model":"ROMANA","collection":"SONATA","color":"BROWN","maxWidthM":2.5,"cost":107.12},{"item":26,"model":"ROLÔ SEM BANDÔ","collection":"SILK ROMANCE","color":"BROWN","maxWidthM":2.5,"cost":85.28},{"item":26,"model":"ROLÔ SEM BANDÔ","collection":"SILK ROMANCE","color":"BLACK","maxWidthM":2.5,"cost":85.28},{"item":26,"model":"ROLÔ COM BANDÔ","collection":"SILK ROMANCE","color":"BROWN","maxWidthM":2.5,"cost":96.2},{"item":26,"model":"ROLÔ COM BANDÔ","collection":"SILK ROMANCE","color":"BLACK","maxWidthM":2.5,"cost":96.2},{"item":27,"model":"ROLÔ SEM BANDÔ","collection":"LUNA","color":"WHITE","maxWidthM":2.0,"cost":85.28},{"item":27,"model":"ROLÔ SEM BANDÔ","collection":"LUNA","color":"BEIGE","maxWidthM":2.0,"cost":85.28},{"item":27,"model":"ROLÔ SEM BANDÔ","collection":"LUNA","color":"STONE","maxWidthM":2.0,"cost":85.28},{"item":27,"model":"ROLÔ SEM BANDÔ","collection":"LUNA","color":"DIM GREY","maxWidthM":2.0,"cost":85.28},{"item":27,"model":"ROLÔ SEM BANDÔ","collection":"LUNA","color":"WALNUT","maxWidthM":2.0,"cost":85.28},{"item":27,"model":"ROLÔ SEM BANDÔ","collection":"LUNA","color":"BLACK","maxWidthM":2.0,"cost":85.28},{"item":27,"model":"ROLÔ COM BANDÔ","collection":"LUNA","color":"WHITE","maxWidthM":2.0,"cost":96.2},{"item":27,"model":"ROLÔ COM BANDÔ","collection":"LUNA","color":"BEIGE","maxWidthM":2.0,"cost":96.2},{"item":27,"model":"ROLÔ COM BANDÔ","collection":"LUNA","color":"STONE","maxWidthM":2.0,"cost":96.2},{"item":27,"model":"ROLÔ COM BANDÔ","collection":"LUNA","color":"DIM GREY","maxWidthM":2.0,"cost":96.2},{"item":27,"model":"ROLÔ COM BANDÔ","collection":"LUNA","color":"WALNUT","maxWidthM":2.0,"cost":96.2},{"item":27,"model":"ROLÔ COM BANDÔ","collection":"LUNA","color":"BLACK","maxWidthM":2.0,"cost":96.2},{"item":27,"model":"ROMANA","collection":"LUNA","color":"WHITE","maxWidthM":2.0,"cost":107.12},{"item":27,"model":"ROMANA","collection":"LUNA","color":"BEIGE","maxWidthM":2.0,"cost":107.12},{"item":27,"model":"ROMANA","collection":"LUNA","color":"STONE","maxWidthM":2.0,"cost":107.12},{"item":27,"model":"ROMANA","collection":"LUNA","color":"DIM GREY","maxWidthM":2.0,"cost":107.12},{"item":27,"model":"ROMANA","collection":"LUNA","color":"WALNUT","maxWidthM":2.0,"cost":107.12},{"item":27,"model":"ROMANA","collection":"LUNA","color":"BLACK","maxWidthM":2.0,"cost":107.12},{"item":28,"model":"ROLÔ SEM BANDÔ","collection":"BAMBOO","color":"WALNUT","maxWidthM":2.5,"cost":85.28},{"item":28,"model":"ROLÔ COM BANDÔ","collection":"BAMBOO","color":"WALNUT","maxWidthM":2.5,"cost":96.2},{"item":28,"model":"ROMANA","collection":"BAMBOO","color":"WALNUT","maxWidthM":2.5,"cost":107.12},{"item":29,"model":"ROLÔ SEM BANDÔ","collection":"MONET","color":"EGGSHELL","maxWidthM":2.0,"cost":85.28},{"item":29,"model":"ROLÔ COM BANDÔ","collection":"MONET","color":"EGGSHELL","maxWidthM":2.0,"cost":96.2},{"item":29,"model":"ROMANA","collection":"MONET","color":"EGGSHELL","maxWidthM":2.0,"cost":107.12},{"item":30,"model":"ROLÔ SEM BANDÔ","collection":"RENAISSANCE","color":"IVORY","maxWidthM":2.0,"cost":85.28},{"item":30,"model":"ROLÔ SEM BANDÔ","collection":"RENAISSANCE","color":"WHITE","maxWidthM":2.0,"cost":85.28},{"item":30,"model":"ROLÔ COM BANDÔ","collection":"RENAISSANCE","color":"IVORY","maxWidthM":2.0,"cost":96.2},{"item":30,"model":"ROLÔ COM BANDÔ","collection":"RENAISSANCE","color":"WHITE","maxWidthM":2.0,"cost":96.2},{"item":30,"model":"ROMANA","collection":"RENAISSANCE","color":"IVORY","maxWidthM":2.0,"cost":107.12},{"item":30,"model":"ROMANA","collection":"RENAISSANCE","color":"WHITE","maxWidthM":2.0,"cost":107.12},{"item":31,"model":"ROLÔ SEM BANDÔ","collection":"DUBLIN","color":"PEARL","maxWidthM":2.2,"cost":118.56},{"item":31,"model":"ROLÔ SEM BANDÔ","collection":"DUBLIN","color":"STONE","maxWidthM":2.2,"cost":118.56},{"item":31,"model":"ROLÔ COM BANDÔ","collection":"DUBLIN","color":"PEARL","maxWidthM":2.2,"cost":135.2},{"item":31,"model":"ROLÔ COM BANDÔ","collection":"DUBLIN","color":"STONE","maxWidthM":2.2,"cost":135.2},{"item":31,"model":"ROMANA","collection":"DUBLIN","color":"PEARL","maxWidthM":2.2,"cost":147.68},{"item":31,"model":"ROMANA","collection":"DUBLIN","color":"STONE","maxWidthM":2.2,"cost":147.68},{"item":32,"model":"ROLÔ SEM BANDÔ","collection":"ROME","color":"DESERT","maxWidthM":2.6,"cost":89.44},{"item":32,"model":"ROLÔ SEM BANDÔ","collection":"ROME","color":"EBONY","maxWidthM":2.6,"cost":89.44},{"item":32,"model":"ROLÔ SEM BANDÔ","collection":"ROME","color":"BROWN","maxWidthM":2.6,"cost":89.44},{"item":32,"model":"ROLÔ SEM BANDÔ","collection":"ROME","color":"IVORY","maxWidthM":2.6,"cost":89.44},{"item":32,"model":"ROLÔ SEM BANDÔ","collection":"ROME","color":"BURBUNDY","maxWidthM":2.6,"cost":89.44},{"item":32,"model":"ROLÔ COM BANDÔ","collection":"ROME","color":"DESERT","maxWidthM":2.6,"cost":101.92},{"item":32,"model":"ROLÔ COM BANDÔ","collection":"ROME","color":"EBONY","maxWidthM":2.6,"cost":101.92},{"item":32,"model":"ROLÔ COM BANDÔ","collection":"ROME","color":"BROWN","maxWidthM":2.6,"cost":101.92},{"item":32,"model":"ROLÔ COM BANDÔ","collection":"ROME","color":"IVORY","maxWidthM":2.6,"cost":101.92},{"item":32,"model":"ROLÔ COM BANDÔ","collection":"ROME","color":"BURBUNDY","maxWidthM":2.6,"cost":101.92},{"item":32,"model":"ROMANA","collection":"ROME","color":"DESERT","maxWidthM":2.6,"cost":113.36},{"item":32,"model":"ROMANA","collection":"ROME","color":"EBONY","maxWidthM":2.6,"cost":113.36},{"item":32,"model":"ROMANA","collection":"ROME","color":"BROWN","maxWidthM":2.6,"cost":113.36},{"item":32,"model":"ROMANA","collection":"ROME","color":"IVORY","maxWidthM":2.6,"cost":113.36},{"item":32,"model":"ROMANA","collection":"ROME","color":"BURBUNDY","maxWidthM":2.6,"cost":113.36},{"item":33,"model":"ROLÔ SEM BANDÔ","collection":"KENYA","color":"CAPPUCCINO","maxWidthM":2.6,"cost":95.68},{"item":33,"model":"ROLÔ COM BANDÔ","collection":"KENYA","color":"CAPPUCCINO","maxWidthM":2.6,"cost":107.12},{"item":33,"model":"ROMANA","collection":"KENYA","color":"CAPPUCCINO","maxWidthM":2.6,"cost":118.56},{"item":34,"model":"ROLÔ SEM BANDÔ","collection":"BLISS","color":"QUARTZ","maxWidthM":2.5,"cost":119.6},{"item":34,"model":"ROLÔ SEM BANDÔ","collection":"BLISS","color":"IVORY","maxWidthM":2.5,"cost":119.6},{"item":34,"model":"ROLÔ SEM BANDÔ","collection":"BLISS","color":"SILVER","maxWidthM":2.5,"cost":119.6},{"item":34,"model":"ROLÔ SEM BANDÔ","collection":"BLISS","color":"JASPER","maxWidthM":2.5,"cost":119.6},{"item":34,"model":"ROLÔ SEM BANDÔ","collection":"BLISS","color":"GOLD STONE","maxWidthM":2.5,"cost":119.6},{"item":34,"model":"ROLÔ COM BANDÔ","collection":"BLISS","color":"QUARTZ","maxWidthM":2.5,"cost":136.24},{"item":34,"model":"ROLÔ COM BANDÔ","collection":"BLISS","color":"IVORY","maxWidthM":2.5,"cost":136.24},{"item":34,"model":"ROLÔ COM BANDÔ","collection":"BLISS","color":"SILVER","maxWidthM":2.5,"cost":136.24},{"item":34,"model":"ROLÔ COM BANDÔ","collection":"BLISS","color":"JASPER","maxWidthM":2.5,"cost":136.24},{"item":34,"model":"ROLÔ COM BANDÔ","collection":"BLISS","color":"GOLD STONE","maxWidthM":2.5,"cost":136.24},{"item":35,"model":"ROLÔ SEM BANDÔ","collection":"BREEZE","color":"CUSTARD","maxWidthM":2.0,"cost":106.08},{"item":35,"model":"ROLÔ SEM BANDÔ","collection":"BREEZE","color":"VANILLA","maxWidthM":2.0,"cost":106.08},{"item":35,"model":"ROLÔ SEM BANDÔ","collection":"BREEZE","color":"SUN","maxWidthM":2.0,"cost":106.08},{"item":35,"model":"ROLÔ SEM BANDÔ","collection":"BREEZE","color":"CHOCOLATE","maxWidthM":2.0,"cost":106.08},{"item":35,"model":"ROLÔ SEM BANDÔ","collection":"BREEZE","color":"OLIVE","maxWidthM":2.0,"cost":106.08},{"item":35,"model":"ROLÔ SEM BANDÔ","collection":"BREEZE","color":"NAVY","maxWidthM":2.0,"cost":106.08},{"item":35,"model":"ROLÔ COM BANDÔ","collection":"BREEZE","color":"CUSTARD","maxWidthM":2.0,"cost":120.64},{"item":35,"model":"ROLÔ COM BANDÔ","collection":"BREEZE","color":"VANILLA","maxWidthM":2.0,"cost":120.64},{"item":35,"model":"ROLÔ COM BANDÔ","collection":"BREEZE","color":"SUN","maxWidthM":2.0,"cost":120.64},{"item":35,"model":"ROLÔ COM BANDÔ","collection":"BREEZE","color":"CHOCOLATE","maxWidthM":2.0,"cost":120.64},{"item":35,"model":"ROLÔ COM BANDÔ","collection":"BREEZE","color":"OLIVE","maxWidthM":2.0,"cost":120.64},{"item":35,"model":"ROLÔ COM BANDÔ","collection":"BREEZE","color":"NAVY","maxWidthM":2.0,"cost":120.64},{"item":35,"model":"ROMANA","collection":"BREEZE","color":"CUSTARD","maxWidthM":2.0,"cost":133.64},{"item":35,"model":"ROMANA","collection":"BREEZE","color":"VANILLA","maxWidthM":2.0,"cost":133.64},{"item":35,"model":"ROMANA","collection":"BREEZE","color":"SUN","maxWidthM":2.0,"cost":133.64},{"item":35,"model":"ROMANA","collection":"BREEZE","color":"CHOCOLATE","maxWidthM":2.0,"cost":133.64},{"item":35,"model":"ROMANA","collection":"BREEZE","color":"OLIVE","maxWidthM":2.0,"cost":133.64},{"item":35,"model":"ROMANA","collection":"BREEZE","color":"NAVY","maxWidthM":2.0,"cost":133.64},{"item":36,"model":"ROLÔ SEM BANDÔ","collection":"SHINE","color":"SB-43 BRANCO","maxWidthM":2.35,"cost":85.28},{"item":36,"model":"ROLÔ SEM BANDÔ","collection":"SHINE","color":"SB-23 BEGE","maxWidthM":2.35,"cost":85.28},{"item":36,"model":"ROLÔ COM BANDÔ","collection":"SHINE","color":"SB-43 BRANCO","maxWidthM":2.35,"cost":96.2},{"item":36,"model":"ROLÔ COM BANDÔ","collection":"SHINE","color":"SB-23 BEGE","maxWidthM":2.35,"cost":96.2},{"item":36,"model":"ROMANA","collection":"SHINE","color":"SB-43 BRANCO","maxWidthM":2.35,"cost":116.9},{"item":36,"model":"ROMANA","collection":"SHINE","color":"SB-23 BEGE","maxWidthM":2.35,"cost":116.9},{"item":37,"model":"ROLÔ SEM BANDÔ","collection":"ODA","color":"GOLD","maxWidthM":2.5,"cost":119.6},{"item":37,"model":"ROLÔ SEM BANDÔ","collection":"ODA","color":"BROWN","maxWidthM":2.5,"cost":119.6},{"item":37,"model":"ROLÔ SEM BANDÔ","collection":"ODA","color":"BLACK","maxWidthM":2.5,"cost":119.6},{"item":37,"model":"ROLÔ COM BANDÔ","collection":"ODA","color":"GOLD","maxWidthM":2.5,"cost":136.24},{"item":37,"model":"ROLÔ COM BANDÔ","collection":"ODA","color":"BROWN","maxWidthM":2.5,"cost":136.24},{"item":37,"model":"ROLÔ COM BANDÔ","collection":"ODA","color":"BLACK","maxWidthM":2.5,"cost":136.24},{"item":38,"model":"ROLÔ SEM BANDÔ","collection":"PLANET","color":"IVORY","maxWidthM":2.7,"cost":95.68},{"item":38,"model":"ROLÔ COM BANDÔ","collection":"PLANET","color":"IVORY","maxWidthM":2.7,"cost":108.8},{"item":38,"model":"ROMANA","collection":"PLANET","color":"IVORY","maxWidthM":2.7,"cost":124.8},{"item":39,"model":"ROLÔ SEM BANDÔ","collection":"KUBIC","color":"SAND","maxWidthM":2.45,"cost":85.28},{"item":39,"model":"ROLÔ SEM BANDÔ","collection":"KUBIC","color":"CHOCOLATE","maxWidthM":2.45,"cost":85.28},{"item":39,"model":"ROLÔ SEM BANDÔ","collection":"KUBIC","color":"GRAPE","maxWidthM":2.45,"cost":85.28},{"item":39,"model":"ROLÔ COM BANDÔ","collection":"KUBIC","color":"SAND","maxWidthM":2.45,"cost":96.2},{"item":39,"model":"ROLÔ COM BANDÔ","collection":"KUBIC","color":"CHOCOLATE","maxWidthM":2.45,"cost":96.2},{"item":39,"model":"ROLÔ COM BANDÔ","collection":"KUBIC","color":"GRAPE","maxWidthM":2.45,"cost":96.2},{"item":39,"model":"ROMANA","collection":"KUBIC","color":"SAND","maxWidthM":2.45,"cost":107.12},{"item":39,"model":"ROMANA","collection":"KUBIC","color":"CHOCOLATE","maxWidthM":2.45,"cost":107.12},{"item":39,"model":"ROMANA","collection":"KUBIC","color":"GRAPE","maxWidthM":2.45,"cost":107.12},{"item":40,"model":"ROLÔ SEM BANDÔ","collection":"MATTIZ","color":"IVORY","maxWidthM":2.0,"cost":106.08},{"item":40,"model":"ROLÔ SEM BANDÔ","collection":"MATTIZ","color":"SAND","maxWidthM":2.0,"cost":106.08},{"item":40,"model":"ROLÔ SEM BANDÔ","collection":"MATTIZ","color":"CUSTARD","maxWidthM":2.0,"cost":106.08},{"item":40,"model":"ROLÔ SEM BANDÔ","collection":"MATTIZ","color":"LIMA","maxWidthM":2.0,"cost":106.08},{"item":40,"model":"ROLÔ SEM BANDÔ","collection":"MATTIZ","color":"SUN","maxWidthM":2.0,"cost":106.08},{"item":40,"model":"ROLÔ SEM BANDÔ","collection":"MATTIZ","color":"AZUL ROYAL","maxWidthM":2.0,"cost":106.08},{"item":40,"model":"ROLÔ SEM BANDÔ","collection":"MATTIZ","color":"COFFE","maxWidthM":2.0,"cost":106.08},{"item":40,"model":"ROLÔ SEM BANDÔ","collection":"MATTIZ","color":"CHOCOLATE","maxWidthM":2.0,"cost":106.08},{"item":40,"model":"ROLÔ COM BANDÔ","collection":"MATTIZ","color":"IVORY","maxWidthM":2.0,"cost":120.64},{"item":40,"model":"ROLÔ COM BANDÔ","collection":"MATTIZ","color":"SAND","maxWidthM":2.0,"cost":120.64},{"item":40,"model":"ROLÔ COM BANDÔ","collection":"MATTIZ","color":"CUSTARD","maxWidthM":2.0,"cost":120.64},{"item":40,"model":"ROLÔ COM BANDÔ","collection":"MATTIZ","color":"LIMA","maxWidthM":2.0,"cost":120.64},{"item":40,"model":"ROLÔ COM BANDÔ","collection":"MATTIZ","color":"SUN","maxWidthM":2.0,"cost":120.64},{"item":40,"model":"ROLÔ COM BANDÔ","collection":"MATTIZ","color":"AZUL ROYAL","maxWidthM":2.0,"cost":120.64},{"item":40,"model":"ROLÔ COM BANDÔ","collection":"MATTIZ","color":"COFFE","maxWidthM":2.0,"cost":120.64},{"item":40,"model":"ROLÔ COM BANDÔ","collection":"MATTIZ","color":"CHOCOLATE","maxWidthM":2.0,"cost":120.64},{"item":40,"model":"ROMANA","collection":"MATTIZ","color":"IVORY","maxWidthM":2.0,"cost":133.64},{"item":40,"model":"ROMANA","collection":"MATTIZ","color":"SAND","maxWidthM":2.0,"cost":133.64},{"item":40,"model":"ROMANA","collection":"MATTIZ","color":"CUSTARD","maxWidthM":2.0,"cost":133.64},{"item":40,"model":"ROMANA","collection":"MATTIZ","color":"LIMA","maxWidthM":2.0,"cost":133.64},{"item":40,"model":"ROMANA","collection":"MATTIZ","color":"SUN","maxWidthM":2.0,"cost":133.64},{"item":40,"model":"ROMANA","collection":"MATTIZ","color":"AZUL ROYAL","maxWidthM":2.0,"cost":133.64},{"item":40,"model":"ROMANA","collection":"MATTIZ","color":"COFFE","maxWidthM":2.0,"cost":133.64},{"item":40,"model":"ROMANA","collection":"MATTIZ","color":"CHOCOLATE","maxWidthM":2.0,"cost":133.64},{"item":41,"model":"ROLÔ SEM BANDÔ","collection":"LINK BRIGHT","color":"NACAR","maxWidthM":2.5,"cost":119.6},{"item":41,"model":"ROLÔ SEM BANDÔ","collection":"LINK BRIGHT","color":"SILVER","maxWidthM":2.5,"cost":119.6},{"item":41,"model":"ROLÔ COM BANDÔ","collection":"LINK BRIGHT","color":"NACAR","maxWidthM":2.5,"cost":136.24},{"item":41,"model":"ROLÔ COM BANDÔ","collection":"LINK BRIGHT","color":"SILVER","maxWidthM":2.5,"cost":136.24},{"item":42,"model":"ROLÔ SEM BANDÔ","collection":"GARBI","color":"WHITE","maxWidthM":2.7,"cost":85.28},{"item":42,"model":"ROLÔ SEM BANDÔ","collection":"GARBI","color":"IVORY","maxWidthM":2.7,"cost":85.28},{"item":42,"model":"ROLÔ SEM BANDÔ","collection":"GARBI","color":"SUNFLOWER","maxWidthM":2.7,"cost":85.28},{"item":42,"model":"ROLÔ SEM BANDÔ","collection":"GARBI","color":"MOSS","maxWidthM":2.7,"cost":85.28},{"item":42,"model":"ROLÔ SEM BANDÔ","collection":"GARBI","color":"CORAL PINK","maxWidthM":2.7,"cost":85.28},{"item":42,"model":"ROLÔ SEM BANDÔ","collection":"GARBI","color":"SAFFRON","maxWidthM":2.7,"cost":85.28},{"item":42,"model":"ROLÔ SEM BANDÔ","collection":"GARBI","color":"BOYSENBERRY","maxWidthM":2.7,"cost":85.28},{"item":42,"model":"ROLÔ SEM BANDÔ","collection":"GARBI","color":"POWDER BLUE","maxWidthM":2.7,"cost":85.28},{"item":42,"model":"ROLÔ SEM BANDÔ","collection":"GARBI","color":"BROWN","maxWidthM":2.7,"cost":85.28},{"item":42,"model":"ROLÔ COM BANDÔ","collection":"GARBI","color":"WHITE","maxWidthM":2.7,"cost":96.2},{"item":42,"model":"ROLÔ COM BANDÔ","collection":"GARBI","color":"IVORY","maxWidthM":2.7,"cost":96.2},{"item":42,"model":"ROLÔ COM BANDÔ","collection":"GARBI","color":"SUNFLOWER","maxWidthM":2.7,"cost":96.2},{"item":42,"model":"ROLÔ COM BANDÔ","collection":"GARBI","color":"MOSS","maxWidthM":2.7,"cost":96.2},{"item":42,"model":"ROLÔ COM BANDÔ","collection":"GARBI","color":"CORAL PINK","maxWidthM":2.7,"cost":96.2},{"item":42,"model":"ROLÔ COM BANDÔ","collection":"GARBI","color":"SAFFRON","maxWidthM":2.7,"cost":96.2},{"item":42,"model":"ROLÔ COM BANDÔ","collection":"GARBI","color":"BOYSENBERRY","maxWidthM":2.7,"cost":96.2},{"item":42,"model":"ROLÔ COM BANDÔ","collection":"GARBI","color":"POWDER BLUE","maxWidthM":2.7,"cost":96.2},{"item":42,"model":"ROLÔ COM BANDÔ","collection":"GARBI","color":"BROWN","maxWidthM":2.7,"cost":96.2},{"item":42,"model":"ROMANA","collection":"GARBI","color":"WHITE","maxWidthM":2.7,"cost":113.36},{"item":42,"model":"ROMANA","collection":"GARBI","color":"IVORY","maxWidthM":2.7,"cost":113.36},{"item":42,"model":"ROMANA","collection":"GARBI","color":"SUNFLOWER","maxWidthM":2.7,"cost":113.36},{"item":42,"model":"ROMANA","collection":"GARBI","color":"MOSS","maxWidthM":2.7,"cost":113.36},{"item":42,"model":"ROMANA","collection":"GARBI","color":"CORAL PINK","maxWidthM":2.7,"cost":113.36},{"item":42,"model":"ROMANA","collection":"GARBI","color":"SAFFRON","maxWidthM":2.7,"cost":113.36},{"item":42,"model":"ROMANA","collection":"GARBI","color":"BOYSENBERRY","maxWidthM":2.7,"cost":113.36},{"item":42,"model":"ROMANA","collection":"GARBI","color":"POWDER BLUE","maxWidthM":2.7,"cost":113.36},{"item":42,"model":"ROMANA","collection":"GARBI","color":"BROWN","maxWidthM":2.7,"cost":113.36},{"item":43,"model":"ROLÔ SEM BANDÔ","collection":"CETIN","color":"COFFE BROWN","maxWidthM":2.8,"cost":95.68},{"item":43,"model":"ROLÔ SEM BANDÔ","collection":"CETIN","color":"CARAMEL","maxWidthM":2.8,"cost":95.68},{"item":43,"model":"ROLÔ SEM BANDÔ","collection":"CETIN","color":"GREEN","maxWidthM":2.8,"cost":95.68},{"item":43,"model":"ROLÔ SEM BANDÔ","collection":"CETIN","color":"ROYAL BLUE","maxWidthM":2.8,"cost":95.68},{"item":43,"model":"ROLÔ COM BANDÔ","collection":"CETIN","color":"COFFE BROWN","maxWidthM":2.8,"cost":106.08},{"item":43,"model":"ROLÔ COM BANDÔ","collection":"CETIN","color":"CARAMEL","maxWidthM":2.8,"cost":106.08},{"item":43,"model":"ROLÔ COM BANDÔ","collection":"CETIN","color":"GREEN","maxWidthM":2.8,"cost":106.08},{"item":43,"model":"ROLÔ COM BANDÔ","collection":"CETIN","color":"ROYAL BLUE","maxWidthM":2.8,"cost":106.08},{"item":43,"model":"ROMANA","collection":"CETIN","color":"COFFE BROWN","maxWidthM":2.8,"cost":114.4},{"item":43,"model":"ROMANA","collection":"CETIN","color":"CARAMEL","maxWidthM":2.8,"cost":114.4},{"item":43,"model":"ROMANA","collection":"CETIN","color":"GREEN","maxWidthM":2.8,"cost":114.4},{"item":43,"model":"ROMANA","collection":"CETIN","color":"ROYAL BLUE","maxWidthM":2.8,"cost":114.4},{"item":44,"model":"ROLÔ SEM BANDÔ","collection":"CRYSTAL PLAIN","color":"BRANCO","maxWidthM":2.8,"cost":101.92},{"item":44,"model":"ROLÔ SEM BANDÔ","collection":"CRYSTAL PLAIN","color":"CHUMBO","maxWidthM":2.8,"cost":101.92},{"item":44,"model":"ROLÔ COM BANDÔ","collection":"CRYSTAL PLAIN","color":"BRANCO","maxWidthM":2.8,"cost":119.6},{"item":44,"model":"ROLÔ COM BANDÔ","collection":"CRYSTAL PLAIN","color":"CHUMBO","maxWidthM":2.8,"cost":119.6},{"item":45,"model":"ROLÔ SEM BANDÔ","collection":"SECRET SPARK","color":"BEIGE","maxWidthM":2.75,"cost":101.92},{"item":45,"model":"ROLÔ SEM BANDÔ","collection":"SECRET SPARK","color":"GRAY","maxWidthM":2.75,"cost":101.92},{"item":45,"model":"ROLÔ SEM BANDÔ","collection":"SECRET SPARK","color":"BROWN","maxWidthM":2.75,"cost":101.92},{"item":45,"model":"ROLÔ SEM BANDÔ","collection":"SECRET SPARK","color":"GRAFITE","maxWidthM":2.75,"cost":101.92},{"item":45,"model":"ROLÔ COM BANDÔ","collection":"SECRET SPARK","color":"BEIGE","maxWidthM":2.75,"cost":119.6},{"item":45,"model":"ROLÔ COM BANDÔ","collection":"SECRET SPARK","color":"GRAY","maxWidthM":2.75,"cost":119.6},{"item":45,"model":"ROLÔ COM BANDÔ","collection":"SECRET SPARK","color":"BROWN","maxWidthM":2.75,"cost":119.6},{"item":45,"model":"ROLÔ COM BANDÔ","collection":"SECRET SPARK","color":"GRAFITE","maxWidthM":2.75,"cost":119.6},{"item":46,"model":"ROLÔ SEM BANDÔ","collection":"MISTRAL","color":"SAND","maxWidthM":2.6,"cost":85.28},{"item":46,"model":"ROLÔ SEM BANDÔ","collection":"MISTRAL","color":"CHOCOLATE","maxWidthM":2.6,"cost":85.28},{"item":46,"model":"ROLÔ SEM BANDÔ","collection":"MISTRAL","color":"BEIGE","maxWidthM":2.6,"cost":85.28},{"item":46,"model":"ROLÔ SEM BANDÔ","collection":"MISTRAL","color":"DARK BROWN","maxWidthM":2.6,"cost":85.28},{"item":46,"model":"ROLÔ COM BANDÔ","collection":"MISTRAL","color":"SAND","maxWidthM":2.6,"cost":96.2},{"item":46,"model":"ROLÔ COM BANDÔ","collection":"MISTRAL","color":"CHOCOLATE","maxWidthM":2.6,"cost":96.2},{"item":46,"model":"ROLÔ COM BANDÔ","collection":"MISTRAL","color":"BEIGE","maxWidthM":2.6,"cost":96.2},{"item":46,"model":"ROLÔ COM BANDÔ","collection":"MISTRAL","color":"DARK BROWN","maxWidthM":2.6,"cost":96.2},{"item":46,"model":"ROMANA","collection":"MISTRAL","color":"SAND","maxWidthM":2.6,"cost":107.12},{"item":46,"model":"ROMANA","collection":"MISTRAL","color":"CHOCOLATE","maxWidthM":2.6,"cost":107.12},{"item":46,"model":"ROMANA","collection":"MISTRAL","color":"BEIGE","maxWidthM":2.6,"cost":107.12},{"item":46,"model":"ROMANA","collection":"MISTRAL","color":"DARK BROWN","maxWidthM":2.6,"cost":107.12},{"item":47,"model":"ROLÔ SEM BANDÔ","collection":"HAWAI","color":"NEVASCA CW-21","maxWidthM":2.4,"cost":89.44},{"item":47,"model":"ROLÔ COM BANDÔ","collection":"HAWAI","color":"NEVASCA CW-21","maxWidthM":2.4,"cost":98.8},{"item":47,"model":"ROMANA","collection":"HAWAI","color":"NEVASCA CW-21","maxWidthM":2.4,"cost":118.56},{"item":48,"model":"ROLÔ SEM BANDÔ","collection":"FIBRAS NATURAIS","color":"SUMATRA NEVASCA","maxWidthM":2.4,"cost":89.44},{"item":48,"model":"ROLÔ SEM BANDÔ","collection":"FIBRAS NATURAIS","color":"CAYMAN AREIA","maxWidthM":2.4,"cost":89.44},{"item":48,"model":"ROLÔ SEM BANDÔ","collection":"FIBRAS NATURAIS","color":"TAITI ORVALHO","maxWidthM":2.4,"cost":89.44},{"item":48,"model":"ROLÔ COM BANDÔ","collection":"FIBRAS NATURAIS","color":"SUMATRA NEVASCA","maxWidthM":2.4,"cost":98.8},{"item":48,"model":"ROLÔ COM BANDÔ","collection":"FIBRAS NATURAIS","color":"CAYMAN AREIA","maxWidthM":2.4,"cost":98.8},{"item":48,"model":"ROLÔ COM BANDÔ","collection":"FIBRAS NATURAIS","color":"TAITI ORVALHO","maxWidthM":2.4,"cost":98.8},{"item":48,"model":"ROMANA","collection":"FIBRAS NATURAIS","color":"SUMATRA NEVASCA","maxWidthM":2.4,"cost":118.56},{"item":48,"model":"ROMANA","collection":"FIBRAS NATURAIS","color":"CAYMAN AREIA","maxWidthM":2.4,"cost":118.56},{"item":48,"model":"ROMANA","collection":"FIBRAS NATURAIS","color":"TAITI ORVALHO","maxWidthM":2.4,"cost":118.56},{"item":49,"model":"ROLÔ SEM BANDÔ","collection":"BAHAMAS","color":"NEVASCA 20K-21","maxWidthM":2.1,"cost":89.44},{"item":49,"model":"ROLÔ COM BANDÔ","collection":"BAHAMAS","color":"NEVASCA 20K-21","maxWidthM":2.1,"cost":98.8},{"item":49,"model":"ROMANA","collection":"BAHAMAS","color":"NEVASCA 20K-21","maxWidthM":2.1,"cost":118.56},{"item":50,"model":"ROLÔ SEM BANDÔ","collection":"AM 3227","color":"CREAM","maxWidthM":2.0,"cost":89.44},{"item":50,"model":"ROLÔ SEM BANDÔ","collection":"AM 3227","color":"BROWN","maxWidthM":2.0,"cost":89.44},{"item":50,"model":"ROLÔ COM BANDÔ","collection":"AM 3227","color":"CREAM","maxWidthM":2.0,"cost":98.8},{"item":50,"model":"ROLÔ COM BANDÔ","collection":"AM 3227","color":"BROWN","maxWidthM":2.0,"cost":98.8},{"item":50,"model":"ROMANA","collection":"AM 3227","color":"CREAM","maxWidthM":2.0,"cost":118.56},{"item":50,"model":"ROMANA","collection":"AM 3227","color":"BROWN","maxWidthM":2.0,"cost":118.56},{"item":51,"model":"ROLÔ SEM BANDÔ","collection":"9815","color":"BRANCO","maxWidthM":1.8,"cost":89.44},{"item":51,"model":"ROLÔ COM BANDÔ","collection":"9815","color":"BRANCO","maxWidthM":1.8,"cost":98.8},{"item":51,"model":"ROMANA","collection":"9815","color":"BRANCO","maxWidthM":1.8,"cost":118.56},{"item":52,"model":"ROLÔ SEM BANDÔ","collection":"9830","color":"PALHA","maxWidthM":1.95,"cost":89.44},{"item":52,"model":"ROLÔ COM BANDÔ","collection":"9830","color":"PALHA","maxWidthM":1.95,"cost":98.8},{"item":52,"model":"ROMANA","collection":"9830","color":"PALHA","maxWidthM":1.95,"cost":118.56},{"item":53,"model":"ROLÔ SEM BANDÔ","collection":"3618","color":"BRANCO","maxWidthM":1.95,"cost":89.44},{"item":53,"model":"ROLÔ SEM BANDÔ","collection":"3618","color":"PALHA","maxWidthM":1.95,"cost":89.44},{"item":53,"model":"ROLÔ COM BANDÔ","collection":"3618","color":"BRANCO","maxWidthM":1.95,"cost":98.8},{"item":53,"model":"ROLÔ COM BANDÔ","collection":"3618","color":"PALHA","maxWidthM":1.95,"cost":98.8},{"item":53,"model":"ROMANA","collection":"3618","color":"BRANCO","maxWidthM":1.95,"cost":118.56},{"item":53,"model":"ROMANA","collection":"3618","color":"PALHA","maxWidthM":1.95,"cost":118.56}];
  const ACCESSORY_COLORS=['BRANCO','MARFIM','PRETO','CINZA','BRONZE','MARROM'];
  const CONJUNTOS={SIMPLES:0,DUPLEX:50,TRIPLEX:100,QUADRIPLEX:150};
  const VALIDATION_TEXT='NECESSITA SER VALIDADO JUNTO À FÁBRICA ANTES DE CONFIRMAR O VALOR!';

  const H25=[
    {n:1,collection:'RQ - LISA',price:145.95},
    {n:2,collection:'RQ - METALIZADA',price:149.10},
    {n:3,collection:'RQ - DUPLA FACE',price:171.15},
    {n:4,collection:'RQ - LISA SEM FURO APARENTE',price:181.65},
    {n:5,collection:'RQ - METALIZADO SEM FURO APARENTE',price:189.00},
    {n:6,collection:'RQ - TEXTURIZADO',price:199.50},
    {n:7,collection:'RQ - DUPLA FACE SEM FURO APARENTE',price:207.90},
    {n:8,collection:'RQ - TEXTURIZADO SEM FURO APARENTE',price:233.10},
    {n:9,collection:'RQ - PERFURADA',price:221.55}
  ];

  const ROLO=[
    {collection:'SCREEN 1%', color:'0001, 0005 e 0006, 1010, 1030 e 1031', max:3.00, amorim:108.29},
    {collection:'SCREEN 3%', color:'3001, 3002, 3008, 3017, 3060 e 3061', max:3.00, amorim:102.44},
    {collection:'SCREEN 3%', color:'3009 ao 3011, 3018 e 3019', max:3.00, amorim:130.78},
    {collection:'SCREEN 3%', color:'3012, 3013', max:3.00, amorim:124.61},
    {collection:'SCREEN 3%', color:'3014 e 3015', max:3.00, amorim:140.60},
    {collection:'SCREEN 5%', color:'3070 ao 3076, 3078, 3079', max:3.00, amorim:92.69},
    {collection:'SCREEN 5%', color:'3096, 3097 e 3098', max:2.50, amorim:92.69},
    {collection:'SCREEN RÚSTICO 3%', color:'3150 e 3151', max:3.00, amorim:142.42},
    {collection:'SCREEN RÚSTICO 5%', color:'3155', max:3.00, amorim:156.72},
    {collection:'SCREEN RÚSTICO 5%', color:'3159, 3160, 3161, 3162 e 3163', max:2.50, amorim:135.98},
    {collection:'SCREEN REFLEX', color:'3121 e 3122 e 3123', max:3.00, amorim:166.53},
    {collection:'SCREEN BK', color:'3200, 3201 e 3203', max:2.50, amorim:149.96},
    {collection:'IBIZA', color:'3350, 3351 e 3353', max:2.60, amorim:99.78},
    {collection:'BLACKOUT PINPOINT', color:'0180 ao 0183 e 0186 ao 0190 - larg. especial 2,5', max:2.50, amorim:96.40},
    {collection:'BLACKOUT PINPOINT', color:'0180 ao 0183 e 0186, 0187 e 0190 - larg. especial 3,0', max:3.00, amorim:99.32},
    {collection:'BLACKOUT PINPOINT', color:'0180 ao 0183 e 0186, 0187 e 0190', max:2.00, amorim:90.94},
    {collection:'REQUINTE BK', color:'0088', max:2.00, amorim:114.27},
    {collection:'REQUINTE BK', color:'0101, 0102, 3042, 3044, 7517 ao 7523', max:3.00, amorim:88.53},
    {collection:'REQUINTE BK', color:'0103', max:2.50, amorim:88.53},
    {collection:'REQUINTE BK', color:'0105, 7511 ao 7516', max:3.00, amorim:105.50},
    {collection:'REQUINTE BK', color:'0106 e 0107', max:2.40, amorim:105.50},
    {collection:'REQUINTE BK', color:'3038', max:3.00, amorim:101.27},
    {collection:'REQUINTE BK', color:'3037', max:3.00, amorim:101.27},
    {collection:'REQUINTE BK', color:'3040', max:2.80, amorim:135.01},
    {collection:'REQUINTE BK', color:'3039', max:3.00, amorim:135.01},
    {collection:'REQUINTE BK', color:'3043', max:2.50, amorim:122.27},
    {collection:'REQUINTE BK', color:'3041', max:2.50, amorim:105.50},
    {collection:'REQUINTE BK', color:'0090, 0096, 7500, 7501, 7504 e 7508', max:2.80, amorim:114.34},
    {collection:'OXFORD BLACKOUT', color:'0410, 0411 e 0414', max:3.00, amorim:168.03},
    {collection:'FLORENÇA', color:'0356', max:2.00, amorim:97.18},
    {collection:'RUSTIC', color:'0053', max:2.00, amorim:114.86},
    {collection:'ELEGANCY', color:'0162', max:2.00, amorim:82.55},
    {collection:'ELEGANCY', color:'0161', max:3.00, amorim:82.55},
    {collection:'ELEGANCY', color:'0126', max:2.50, amorim:75.99},
    {collection:'ELEGANCY', color:'0128', max:2.50, amorim:75.99},
    {collection:'ELEGANCY', color:'0170, 0177', max:3.00, amorim:82.55},
    {collection:'ELEGANCY', color:'0171 e 0178', max:2.50, amorim:82.55},
    {collection:'VENEZA', color:'0076 e 0077', max:2.50, amorim:82.10},
    {collection:'DUBAI', color:'0221 e 0227', max:2.60, amorim:156.78},
    {collection:'MANHATTAN', color:'0485 ao 0489', max:2.80, amorim:96.92},
    {collection:'SEVILHA', color:'3354, 3355, 3356, 3357, 3358 e 3361', max:2.50, amorim:74.36},
    {collection:'LISBOA', color:'3380, 3381, 3382, 3383, 3384, 3385, 3386', max:2.80, amorim:74.36},
    {collection:'BARCELONA', color:'3390, 3391, 3392, 3393, 3394', max:2.80, amorim:96.92},
    {collection:'FINESSE BK', color:'6500 ao 6808', max:3.00, amorim:135.07},
    {collection:'TRONCOSO', color:'8800 ao 8804', max:3.00, amorim:81.45},
    {collection:'CARAÍVA BK', color:'8900 ao 8904', max:3.00, amorim:112.78},
    {collection:'CAMBURI BK', color:'9200 ao 9209', max:3.00, amorim:112.78},
    {collection:'MARAGOGI BK', color:'7600 ao 7604', max:2.80, amorim:146.64},
    {collection:'IPANEMA', color:'7800 ao 7804', max:2.80, amorim:103.48},
    {collection:'NORONHA', color:'8600 ao 8606', max:2.80, amorim:103.48},
    {collection:'LEBLON', color:'8200 ao 8205', max:2.80, amorim:103.48}
  ];

  const ROMANA=[
    {collection:'SCREEN 1%', color:'0001, 0005 e 0006, 1010, 1030 e 1031', max:3.00, amorim:211.00},
    {collection:'SCREEN FIBER GLASS 1%', color:'6001', max:3.00, amorim:304.80},
    {collection:'SCREEN 3%', color:'3001, 3002, 3008, 3017, 3060 e 3061', max:3.00, amorim:190.90},
    {collection:'SCREEN 3%', color:'3009 ao 3011, 3018 e 3019', max:3.00, amorim:204.40},
    {collection:'SCREEN 3%', color:'3012 e 3013', max:3.00, amorim:194.60},
    {collection:'SCREEN 3%', color:'3014, 3015', max:3.00, amorim:213.40},
    {collection:'SCREEN FIBER GLASS 3%', color:'6101', max:3.00, amorim:268.60},
    {collection:'SCREEN 5%', color:'3070 ao 3076, 3078 e 3079', max:3.00, amorim:178.20},
    {collection:'SCREEN 5%', color:'3096, 3097 e 3098', max:2.50, amorim:178.20},
    {collection:'SCREEN FIBER GLASS 5%', color:'6202', max:3.00, amorim:250.70},
    {collection:'SCREEN RÚSTICO 3%', color:'3150 e 3151', max:3.00, amorim:205.30},
    {collection:'SCREEN RÚSTICO 5%', color:'3159, 3160, 3161, 3162 e 3163', max:2.50, amorim:202.40},
    {collection:'SCREEN RÚSTICO 5%', color:'3155', max:3.00, amorim:225.70},
    {collection:'SCREEN REFLEX', color:'3121, 3122 e 3123', max:3.00, amorim:275.00},
    {collection:'SCREEN BK', color:'3200, 3201 e 3203', max:2.50, amorim:283.10},
    {collection:'IBIZA', color:'3350, 3351 e 3353', max:2.60, amorim:202.50},
    {collection:'BLACKOUT PINPOINT', color:'0180 ao 0183 e 0186 ao 0190 - larg. especial 2,5', max:2.50, amorim:187.80},
    {collection:'BLACKOUT PINPOINT', color:'0180 ao 0183 e 0186, 0187 e 0190 - larg. especial 3,0', max:3.00, amorim:193.60},
    {collection:'BLACKOUT PINPOINT', color:'0180 ao 0183 e 0186, 0187 e 0190', max:2.00, amorim:177.20},
    {collection:'REQUINTE BK', color:'0088', max:2.00, amorim:212.80},
    {collection:'REQUINTE BK', color:'0101, 0102, 3042, 3044, 7517 ao 7523', max:3.00, amorim:172.50},
    {collection:'REQUINTE BK', color:'0103', max:2.50, amorim:172.50},
    {collection:'REQUINTE BK', color:'0105, 7511 ao 7516', max:3.00, amorim:174.40},
    {collection:'REQUINTE BK', color:'0106 e 0107', max:2.40, amorim:174.40},
    {collection:'REQUINTE BK', color:'3040', max:2.80, amorim:218.50},
    {collection:'REQUINTE BK', color:'3037, 3038 e 3039', max:3.00, amorim:218.50},
    {collection:'REQUINTE BK', color:'3043', max:2.50, amorim:214.50},
    {collection:'REQUINTE BK', color:'3041', max:2.50, amorim:174.40},
    {collection:'REQUINTE BK', color:'7500 e 7501', max:2.80, amorim:212.80},
    {collection:'REQUINTE BK', color:'0090, 0096, 7504 e 7508', max:2.80, amorim:181.80},
    {collection:'OXFORD BLACKOUT', color:'0410, 0411 e 0414', max:3.00, amorim:210.50},
    {collection:'FLORENÇA', color:'0356', max:2.00, amorim:161.50},
    {collection:'RUSTIC', color:'0053', max:2.00, amorim:185.70},
    {collection:'ELEGANCY', color:'0162', max:2.00, amorim:144.80},
    {collection:'ELEGANCY', color:'0161', max:3.00, amorim:144.80},
    {collection:'ELEGANCY', color:'0126', max:2.50, amorim:133.30},
    {collection:'ELEGANCY', color:'0128', max:2.50, amorim:133.30},
    {collection:'ELEGANCY', color:'0170 e 0177', max:3.00, amorim:144.80},
    {collection:'ELEGANCY', color:'0171 e 0178', max:2.50, amorim:144.80},
    {collection:'VENEZA', color:'0060', max:2.50, amorim:172.30},
    {collection:'VENEZA', color:'0076 e 0077', max:2.50, amorim:144.00},
    {collection:'DUBAI', color:'0221 e 0227', max:2.60, amorim:229.60},
    {collection:'MANHATTAN', color:'0485 ao 0490', max:2.80, amorim:174.50},
    {collection:'SEVILHA', color:'3354, 3355, 3356, 3357, 3358 e 3361', max:2.50, amorim:144.00},
    {collection:'FINESSE BK', color:'6500 ao 6808', max:3.00, amorim:218.60},
    {collection:'TRONCOSO', color:'8800 ao 8804', max:3.00, amorim:150.30},
    {collection:'CARAÍVA BK', color:'8900 ao 8904', max:3.00, amorim:208.20},
    {collection:'CAMBURI BK', color:'9200 ao 9209', max:3.00, amorim:208.20},
    {collection:'IPANEMA', color:'7800 ao 7804', max:2.80, amorim:191.00},
    {collection:'NORONHA', color:'8600 ao 8606', max:2.80, amorim:191.00},
    {collection:'LEBLON', color:'8200 ao 8205', max:2.80, amorim:191.00}
  ];

  const TUBES={
    '32MM':{minW:0.40,maxW:1.80,minH:0.30,minBillH:1.00,maxH:3.00,maxArea:3.50},
    '38MM':{minW:0.40,maxW:2.40,minH:0.30,minBillH:1.00,maxH:3.50,maxArea:5.20},
    '38MM RED. PESO MOLA':{minW:0.85,maxW:2.40,minH:0.30,minBillH:1.00,maxH:4.00,maxArea:8.20},
    'AUTO STOP':{minW:0.40,maxW:3.00,minH:0.30,minBillH:1.00,maxH:4.50,maxArea:5.20},
    '53MM':{minW:0.90,maxW:3.00,minH:0.30,minBillH:1.00,maxH:6.00,maxArea:12.00},
    '53MM RED. PESO MOLA':{minW:0.90,maxW:3.00,minH:0.30,minBillH:1.00,maxH:6.00,maxArea:12.00}
  };
  // Valores de fábrica por metro linear, aprovados em 26/10/2026.
  const BANDO_COSTS={'BARRA NIVELADORA 32/38':18,'BARRA NIVELADORA 53':25,'BANDÔ CONJUGADO':75,'BANDÔ FLAT':70,'BANDÔ FLAT REVESTIDO':90,'BANDÔ BOX 70':95,'BANDÔ BOX 90':110,'BANDÔ BOX GRANDE':238,'BANDÔ SEMI BOX GRANDE':200};
  const BOX_GUIDE_COSTS={'60MM':48,'80MM':65};
  const BARS=[
    {name:'BARRA NIVELADORA 32/38',tubes:['32MM','38MM','38MM RED. PESO MOLA']},
    {name:'BARRA NIVELADORA 53',tubes:['53MM','53MM RED. PESO MOLA','AUTO STOP']},
    {name:'BANDÔ CONJUGADO',tubes:['32MM','38MM','38MM RED. PESO MOLA']},
    {name:'BANDÔ FLAT',tubes:Object.keys(TUBES)},
    {name:'BANDÔ FLAT REVESTIDO',tubes:Object.keys(TUBES)},
    {name:'BANDÔ BOX 70',tubes:['32MM']},
    {name:'BANDÔ BOX 90',tubes:['38MM','38MM RED. PESO MOLA']},
    {name:'BANDÔ BOX GRANDE',tubes:['53MM','53MM RED. PESO MOLA','AUTO STOP']},
    {name:'BANDÔ SEMI BOX GRANDE',tubes:['53MM','53MM RED. PESO MOLA','AUTO STOP']}
  ];
  function boxSpecification(widthCm){const w=Number(widthCm);return w<=150?{tube:'32MM',bar:'BANDÔ BOX 70'}:w<=200?{tube:'38MM',bar:'BANDÔ BOX 90'}:{tube:'52MM',bar:'BANDÔ BOX GRANDE'};}
  function barsFor(tube){return BARS.filter(b=>b.tubes.includes(tube));}


  function cfg(){
    db.settings=db.settings||{};
    db.settings.blindsV1283=db.settings.blindsV1283||{minArea:1.2,cashDiscount:8};
    db.settings.blindInventory=db.settings.blindInventory||[];
    return db.settings.blindsV1283;
  }
  function p18Factor(){return 1 + Number(db.priceConfig?.terms?.p18AddPct||0)/100}
  function h25P18Factor(){return p18Factor()}
  function quotePreviewValues(p4){return {p4, cash:p4*0.92, p18:p4*p18Factor()};}
  function fixed(n){return Number(n||0).toFixed(2).replace('.',',')}
  function toM(v){return Number(v||0)/100}
  function billAreaFromCm(wCm,hCm){const w=toM(wCm),h=toM(hCm),billH=Math.max(1.0,h);return Math.max(1.2,w*billH)}
  function h25InventoryItem(r){return {id:uid(),seedKey:`RQ-H25-${r.n}`,sku:`RQ-H25-${String(r.n).padStart(2,'0')}`,supplier:'REQUINTE',model:'HORIZONTAL 25MM',collection:r.collection,color:'CÓDIGO DIGITÁVEL',maxWidthM:0,maxHeightCm:0,cost:Number(r.price),markup:100,stockMode:'ILIMITADO',qty:0,active:true,sourceItem:r.n};}
  function seedInventory(){
    cfg();
    // Migração incremental: jamais descartar cadastros existentes do D1.
    const list=db.settings.blindInventory;
    const keys=new Set(list.map(x=>x.seedKey).filter(Boolean));
    // Mantém todas as coleções históricas Requinte, inclusive edições manuais.
    for(const r of H25){
      const key=`RQ-H25-${r.n}`;
      const similar=list.some(x=>norm(x.supplier)==='REQUINTE'&&norm(x.model)==='HORIZONTAL 25MM'&&norm(x.collection).replace(/^RQ\s*-\s*/,'')===norm(r.collection).replace(/^RQ\s*-\s*/,''));
      if(!keys.has(key)&&!similar){const item=h25InventoryItem(r);list.push(item);keys.add(key)}
    }
    for(const row of REQUINTE_PROMO_2026.filter(x=>x.item>=2&&x.item<=17)){
      const key=`RQ-OCT26-${row.item}-${row.model}-${row.color}`;
      if(keys.has(key))continue;
      const similar=list.find(x=>x.supplier==='REQUINTE'&&x.model===row.model&&x.collection===row.collection&&x.color===row.color);
      if(similar){similar.seedKey=similar.seedKey||key;keys.add(key);continue;}
      const sku=`RQ-${String(row.item).padStart(2,'0')}-${row.model==='ROMANA'?'RM':row.model==='ROLÔ SEM BANDÔ'?'RS':'RC'}-${String(REQUINTE_PROMO_2026.filter(x=>x.item===row.item&&x.model===row.model).findIndex(x=>x.color===row.color)+1).padStart(2,'0')}`;
      list.push({id:uid(),seedKey:key,sku,supplier:'REQUINTE',model:row.model,collection:row.collection,color:row.color,maxWidthM:row.maxWidthM,cost:row.cost,markup:100,active:true,stockMode:'ILIMITADO',qty:0,promoValidUntil:'2026-10-31',promoBase:'REDONDA'});keys.add(key);keys.add(key);
    }
    if(!(db.settings&&db.settings.amorim2026)) for(const model of ['ROLÔ','ROMANA']) for(const row of currentCatalog(model)) for(const color of expandColorCodes(row.color)){
      const key=`AM-${model}-${row.collection}-${color}-${row.max}`;
      if(keys.has(key))continue;
      const existing=list.find(x=>x.supplier==='AMORIM'&&x.model===model&&x.collection===row.collection&&x.color===color&&Number(x.maxWidthM)===Number(row.max));
      if(existing){existing.seedKey=key;keys.add(key);continue}
      let sequence=1;const taken=new Set(list.map(x=>x.sku));
      let sku;do{sku=`AM-${model==='ROLÔ'?'RL':'RM'}-${String(sequence++).padStart(5,'0')}`}while(taken.has(sku));
      list.push({id:uid(),seedKey:key,sku,supplier:'AMORIM',model,collection:row.collection,color,maxWidthM:row.max,maxHeightCm:0,amorimPrice:row.amorim,cost:row.amorim*.70,markup:100,stockMode:'ILIMITADO',qty:0,active:true});keys.add(key);
    }
  }

  function inv(){seedInventory();return db.settings.blindInventory||[]}
  function availableInventory(){return inv().filter(x=>x.active!==false&&(x.stockMode==='ILIMITADO'||Number(x.qty||0)>0));}
  function itemById(id){return inv().find(x=>String(x.id)===String(id));}
  function nextBlindSku(){
    const used=new Set(inv().map(x=>String(x.sku||'').toUpperCase()).filter(Boolean));
    let i=1;while(used.has(`PER-${String(i).padStart(6,'0')}`))i++;return `PER-${String(i).padStart(6,'0')}`;
  }
  function nextBlindSkuFor(brand){
    const prefix=brand==='REQUINTE'?'RQ-NV-':'AM-NV-';
    const used=new Set(inv().map(x=>String(x.sku||'').toUpperCase()));
    let seq=1, sku='';do{sku=prefix+String(seq++).padStart(6,'0')}while(used.has(sku));return sku;
  }
  function uniq(arr){return [...new Set(arr.filter(Boolean))].sort((a,b)=>String(a).localeCompare(String(b),'pt-BR'));}
  function expandColorCodes(label){
    const txt=String(label||'').split(' - ')[0].replace(/\s+e\s+/gi,',').replace(/;/g,',');
    const out=[];
    for(const part of txt.split(',')){
      const st=part.trim();const m=st.match(/^(\d{3,4})\s+(?:ao|a)\s+(\d{3,4})$/i);
      if(m){const from=Number(m[1]),to=Number(m[2]);if(to>=from&&to-from<=200){for(let j=from;j<=to;j++)out.push(String(j).padStart(m[1].length,'0'));}continue;}
      const single=st.match(/^(\d{3,4})$/);if(single)out.push(single[1]);
    }
    return [...new Set(out)];
  }
  function currentCatalog(model){return model==='ROLÔ'?ROLO:model==='ROMANA'?ROMANA:[]}
  function currentCollections(model,brand){return uniq((db.settings.blindInventory||[]).filter(x=>x.model===model&&x.supplier===brand&&x.active!==false).map(x=>x.collection));}
  function currentEntries(model,collection,brand){return (db.settings.blindInventory||[]).filter(x=>x.model===model&&x.collection===collection&&x.supplier===brand&&x.active!==false);}
  function currentColors(model,collection,brand){return uniq(currentEntries(model,collection,brand).map(x=>x.color));}
  function selectedEntry(model,collection,color,brand){return currentEntries(model,collection,brand).find(x=>x.color===color)||currentEntries(model,collection,brand)[0]||null;}

  function tubeOptions(){return Object.keys(TUBES).map(x=>`<option>${esc(x)}</option>`).join('')}
  function barOptions(tube='32MM'){return barsFor(tube).map(x=>`<option>${esc(x.name)}</option>`).join('')}
  function configOptions(){return Object.keys(CONJUNTOS).map(x=>`<option>${esc(x)}</option>`).join('')}
  function eligibleTube(t,w,h){const x=TUBES[t];return x&&w>=x.minW&&w<=x.maxW&&h>=x.minH&&h<=x.maxH&&w*h<=x.maxArea;}
  function autoTube(w,h){return ['32MM','38MM','53MM'].find(k=>eligibleTube(k,w,h))||'53MM';}
  function blindCalc(model,item,opts){
    const w=toM(opts.w),h=toM(opts.h); if(!(w>0&&h>0)) return null;
    const area=w*h, billArea=billAreaFromCm(opts.w,opts.h), alerts=[], info=[];
    let p4=0, cash=0, p18=0;

    if(opts.brand==='REQUINTE'){
      p4=billArea*Number(item.cost||0)*(1+Number(item.markup??100)/100);
      if(opts.drive!=='MANUAL' && model.startsWith('ROLÔ')){const withBando=model==='ROLÔ COM BANDÔ';const motor=opts.drive==='MOTORIZADO WIFI'?(withBando?1050:715):(withBando?880:615);p4+=(motor+185)*(1+Number(item.markup??100)/100);info.push('CONTROLE DE 4 CANAIS INCLUÍDO. BASE REDONDA.');}
      cash=p4*.95;p18=cash/.82;
      if(Number(item.maxWidthM)>0 && w>Number(item.maxWidthM)+1e-9)alerts.push(`LARGURA ACIMA DO LIMITE: ${fixed(w)} m. Máximo para este tecido: ${fixed(item.maxWidthM)} m. Não é permitido adicionar.`);
    } else {
      const costAmorim=(window.VelumNI&&window.VelumNI.amCost)?window.VelumNI.amCost(item):Number(item.cost??(Number(item.amorimPrice||item.amorim||0)*.7));
      p4=billArea*costAmorim*(1+((window.VelumNI&&window.VelumNI.amMarkup)?window.VelumNI.amMarkup(item):80)/100);
      if(model==='ROLÔ'||model==='CAIXA BOX'){
        const t=String(opts.tube||'32MM');const perc=t.startsWith('38MM')?.05:(t.startsWith('53MM')||t==='52MM')?.10:0;
        const fixedAdd=t==='38MM RED. PESO MOLA'?80:t==='53MM RED. PESO MOLA'?150:0;
        p4=p4*(1+perc)+fixedAdd;
      }
      p4+=Number(CONJUNTOS[opts.config]||0);
      const base4=p4;
      let accessories4=0;
      if(model==='ROLÔ'||model==='CAIXA BOX'){
        const band=model==='CAIXA BOX'?boxSpecification(opts.w).bar:String(opts.bar||'');
        const unitCost=BANDO_COSTS[band];
        if(unitCost){accessories4+=w*unitCost*2;info.push(`${band}: ${fixed(w)} m lineares.`);}
        if(model==='CAIXA BOX'){
          const guide=String(opts.guide||'60MM');
          const guideCost=BOX_GUIDE_COSTS[guide]||BOX_GUIDE_COSTS['60MM'];
          const length=2*h+w;
          accessories4+=length*guideCost*2;
          info.push(`CAIXA BOX: guias ${guide}; 2 laterais + 1 inferior = ${fixed(length)} m; ${band} obrigatório.`);
        }
      }
      p4=base4+accessories4;
      cash=p4*.92;
      p18=base4*p18Factor()+(accessories4*.92/.82);
      if(w>Number(item.maxWidthM||item.max||999)+1e-9) alerts.push(`Largura máxima da coleção: ${fixed(item.maxWidthM||item.max)} m.`);
      if(h<0.30) alerts.push('Altura mínima de fabricação: 0,30 m.');
      if(h > 3*w) alerts.push('Altura superior a 3 vezes a largura: risco de canoamento, rugas, flacidez e efeito cone.');
      if(/BLACKOUT PINPOINT/i.test(item.collection) && /(2,5|3,0)/.test(String(item.color))) alerts.push('BK PINPOINT / largura especial pode apresentar diferença considerável de tonalidade.');
      info.push('Metragem mínima cobrada por peça: 1,20 m². Altura mínima cobrada: 1,00 m.');
      if(model==='ROLÔ'||model==='CAIXA BOX')info.push('O tecido da cortina rolô é 3,5 cm menor que a largura total da peça.');
      if(model==='ROLÔ'||model==='CAIXA BOX'){
        const tube=TUBES[opts.tube]||TUBES['53MM'];
        if(model!=='CAIXA BOX' && w < Number(tube.minW||0)-1e-9) alerts.push(`Largura mínima do ${opts.tube}: ${fixed(tube.minW)} m.`);
        if(model!=='CAIXA BOX' && w > Number(tube.maxW||999)+1e-9) alerts.push(`Largura máxima do ${opts.tube}: ${fixed(tube.maxW)} m.`);
        if(model!=='CAIXA BOX' && h > Number(tube.maxH||999)+1e-9) alerts.push(`Altura máxima do ${opts.tube}: ${fixed(tube.maxH)} m.`);
        if(model!=='CAIXA BOX' && area > Number(tube.maxArea||999)+1e-9) alerts.push(`Área máxima do ${opts.tube}: ${fixed(tube.maxArea)} m².`);
        const bar=BARS.find(x=>x.name===opts.bar);
        if(model==='ROLÔ' && (!bar || !bar.tubes.includes(opts.tube))) alerts.push(`O modelo de barra / bandô “${opts.bar}” não é compatível com o tubo ${opts.tube}.`);
        if(opts.tube==='AUTO STOP'){
          if(!/BANDÔ|BARRA NIVELADORA/.test(opts.bar||'')) alerts.push('Auto Stop exige obrigatoriamente bandô ou barra niveladora.');
          info.push('Auto Stop utiliza base redonda.');
        }
        if(/BANDÔ CONJUGADO/i.test(opts.bar||'') && w>3.5) alerts.push('Bandô conjugado permite largura máxima de 3,50 m.');
        if(/BANDÔ BOX 90/i.test(opts.bar||'') && w>3.5) alerts.push('Bandô Box 90 permite largura máxima de 3,50 m.');
        if(/BANDÔ BOX 70/i.test(opts.bar||'') && opts.tube!=='32MM') alerts.push('Bandô Box 70 somente para tubos de 32 mm.');
        if(/NOBLETTE/i.test(item.collection)){
          if(h>2.8) alerts.push('Coleções Noblette possuem altura máxima de 2,80 m.');
          if(/BANDÔ/i.test(opts.bar||'')) alerts.push('Rolô com tecido Noblette não pode ter rolamento invertido quando solicitado com bandô.');
        }
      }
    }
    return {area,billArea,p4,cash,p18,alerts,info,needsValidation:true};
  }

  // Cada fornecedor possui entrada própria no menu, filtros e cadastro; os dados legados permanecem em blindInventory com supplier imutável.
  for(const [id,label] of [['blindInventoryAmorim','ESTOQUE PERSIANAS - AMORIM'],['blindInventoryRequinte','ESTOQUE PERSIANAS - REQUINTE']]){
    if(!NAV.some(x=>x[0]===id)) NAV.push([id,label,'gestor']);
  }
  const sg=NAV_GROUPS.find(x=>x.id==='stock');
  if(sg){sg.items=sg.items.filter(x=>x!=='blindInventory');for(const id of ['blindInventoryAmorim','blindInventoryRequinte'])if(!sg.items.includes(id))sg.items.push(id);}
  let activeBlindSupplier='AMORIM';

  function ensureView(){
    if(document.getElementById('view-blindInventory')) return;
    const main=document.querySelector('.main'); if(!main) return;
    const s=document.createElement('section'); s.id='view-blindInventory'; s.className='view';
    s.innerHTML=`<header class="topbar"><div><h1 id="blindInventoryTitle">Estoque Persianas - Amorim</h1><p>Catálogos separados por fornecedor: Amorim e Requinte. Requinte exclusiva ao gestor.</p></div><div class="actions"><button id="blindNewBtn" class="btn primary">+ NOVO ITEM</button></div></header><div id="blindInventorySummary" class="kpis" style="margin-bottom:14px"></div><div class="card"><div class="toolbar"><select id="blindInventorySupplier"><option value="AMORIM">ESTOQUE AMORIM</option>${isGestor()?'<option value="REQUINTE">ESTOQUE REQUINTE</option>':''}</select><input id="blindInventorySearch" class="search" placeholder="Buscar coleção, cor ou SKU"><select id="blindInventoryModelFilter"><option value="">TODOS OS MODELOS</option></select></div><div class="table-wrap"><table class="table"><thead><tr><th>SKU</th><th>Modelo</th><th>Coleção</th><th>Cor</th><th>4x/m²</th><th>À vista/m²</th><th>18x/m²</th><th>Status</th><th>Ações</th></tr></thead><tbody id="blindInventoryTable"></tbody></table></div></div>`;
    main.insertBefore(s,document.getElementById('view-receivables')||null);
    document.getElementById('blindNewBtn').style.display=isGestor()?'':'none';document.getElementById('blindNewBtn').onclick=()=>openBlindItemEditor();
    document.getElementById('blindInventorySearch').oninput=renderBlindInventory;document.getElementById('blindInventorySupplier').onchange=()=>{activeBlindSupplier=document.getElementById('blindInventorySupplier').value;renderBlindInventory();};
    document.getElementById('blindInventoryModelFilter').onchange=renderBlindInventory;
  }
  window.renderBlindInventory=function(){
    ensureView(); seedInventory();
    const brand=activeBlindSupplier; const bs=document.getElementById('blindInventorySupplier');if(bs){bs.value=brand;bs.closest('.toolbar').style.gridTemplateColumns='1fr 1fr';bs.style.display='none';}const tt=document.getElementById('blindInventoryTitle');if(tt)tt.textContent='Estoque Persianas - '+(brand==='REQUINTE'?'Requinte':'Amorim');const list=inv().filter(x=>norm(x.supplier)===brand&&(isGestor()||brand==='AMORIM')), q=norm(document.getElementById('blindInventorySearch')?.value||''), mf=document.getElementById('blindInventoryModelFilter')?.value||'';
    const models=uniq(list.map(x=>x.model));
    const sel=document.getElementById('blindInventoryModelFilter'); if(sel){ const old=sel.value; sel.innerHTML='<option value="">TODOS OS MODELOS</option>'+models.map(x=>`<option ${old===x?'selected':''}>${esc(x)}</option>`).join(''); }
    const rows=list.filter(x=>(!mf||x.model===mf)&&(!q||norm([x.sku,x.model,x.collection,x.color].join(' ')).includes(q)));
    const tb=document.getElementById('blindInventoryTable'); if(!tb) return;
    document.getElementById('blindInventorySummary').innerHTML=[['Itens cadastrados',list.length],['Disponíveis',availableInventory().length],['Modelos',uniq(list.map(x=>x.model)).join(' / ')],['Fornecedor',brand]].map(x=>`<div class="kpi"><span>${x[0]}</span><strong>${x[1]}</strong></div>`).join('');
    tb.innerHTML=rows.map(x=>{ const p4=(x.supplier==='AMORIM'&&window.VelumNI&&window.VelumNI.amCost)?window.VelumNI.amCost(x)*(1+window.VelumNI.amMarkup(x)/100):Number(x.cost||0)*(1+Number(x.markup??100)/100), cash=p4*(x.supplier==='REQUINTE'?.95:.92), p18=x.supplier==='REQUINTE'?cash/.82:p4*p18Factor(); return `<tr><td>${esc(x.sku)}</td><td>${esc(x.model)}</td><td>${esc(x.collection)}</td><td>${esc(x.color)}</td><td>${money(p4)}</td><td>${money(cash)}</td><td>${money(p18)}</td><td><span class="badge ${x.active===false?'warn':'ok'}">${x.active===false?'INATIVO':'ATIVO'}</span></td><td><button class="btn ghost" onclick="openBlindItemEditor('${esc(x.id)}')">Editar</button> <button class="btn danger" onclick="deleteBlindItem('${esc(x.id)}')">Excluir</button></td></tr>` }).join('') || '<tr><td colspan="9">Nenhum item.</td></tr>';
  }
  window.openBlindItemEditor=function(id){
    if(!isGestor())return alert('Somente gestor pode modificar estoque de persianas.');seedInventory(); const p=typeof id==='string'?itemById(id):id; if(id&&!p) return alert('Item não encontrado.');
    const brand=p?.supplier||activeBlindSupplier;const autoSku=p?.sku||nextBlindSkuFor(brand);
    openModal(`<h2>${p?'Editar':'Novo'} item • Estoque de Persianas</h2><div class="grid two"><label class="field">SKU <span class="muted">(automático)</span><input id="biSku" value="${esc(autoSku)}" readonly style="background:#f2f5f4;cursor:not-allowed"></label><label class="field">Fornecedor<input id="biSupplier" value="${esc(brand)}" readonly></label><label class="field">Modelo<select id="biModel">${MODELS.filter(x=>brand==='AMORIM'?['ROLÔ','ROMANA','CAIXA BOX'].includes(x):!['ROLÔ'].includes(x)).map(x=>`<option ${p?.model===x?'selected':''}>${esc(x)}</option>`).join('')}</select></label><label class="field">Coleção<input id="biCollection" value="${esc(p?.collection||'')}"></label><label class="field">Cor<input id="biColor" value="${esc(p?.color||'')}"></label><label class="field">Largura máxima tecido (m)<input id="biMaxWidth" type="number" step="0.01" min="0" value="${Number(p?.maxWidthM||0)}"></label><label class="field">Custo / tabela por m²<input id="biCost" type="number" step="0.01" min="0" value="${Number(p?.cost||0)}"></label><label class="field">Markup (%)<input id="biMarkup" type="number" step="0.01" min="0" value="${Number(p?.markup??100)}"></label><label class="field">Status<select id="biActive"><option value="1">ATIVO</option><option value="0">INATIVO</option></select></label></div><div class="actions" style="margin-top:14px"><button id="biSave" class="btn primary">SALVAR</button></div>`);
    document.getElementById('biActive').value=p?.active===false?'0':'1';
    document.getElementById('biSave').onclick=()=>{ const o=p||{id:uid()}; Object.assign(o,{sku:p?.sku||nextBlindSkuFor(brand),supplier:brand,model:document.getElementById('biModel').value.trim().toUpperCase(),collection:document.getElementById('biCollection').value.trim().toUpperCase(),color:document.getElementById('biColor').value.trim().toUpperCase(),cost:Number(document.getElementById('biCost').value||0),maxWidthM:Number(document.getElementById('biMaxWidth').value||0),markup:Number(document.getElementById('biMarkup').value||100),active:document.getElementById('biActive').value==='1',stockMode:'ILIMITADO',qty:0,seedKey:p?.seedKey||''}); if(!o.model||!o.collection||!o.color||!(o.cost>=0)||!(o.maxWidthM>0)) return alert('Informe modelo, coleção, cor, custo e largura máxima do tecido.'); if(!p) inv().push(o); queueSave(); closeModal(); renderBlindInventory(); };
  }
  window.deleteBlindItem=function(id){if(!isGestor())return alert('Somente gestor pode excluir itens.'); const p=itemById(id); if(!p||!confirm(`Excluir ${p.model} • ${p.collection}?`)) return; db.settings.blindInventory=inv().filter(x=>String(x.id)!==String(id)); queueSave(); renderBlindInventory(); };

  function bindBlindButton(){ const old=document.getElementById('addBlindBtn'); if(!old||old.dataset.v1283) return; const b=old.cloneNode(true); b.dataset.v1283='1'; old.parentNode.replaceChild(b,old); b.onclick=openBlindV1258; }
  function show(el,on){ const n=document.getElementById(el); if(n) n.style.display=on?'block':'none'; }
  function opt(list, current=''){ return list.map(x=>`<option ${String(x)===String(current)?'selected':''}>${esc(String(x))}</option>`).join(''); }
  window.openBlindV1258=function(editItem){
    seedInventory();
    const EDIT=(editItem&&editItem.id&&!editItem.velum)?editItem:null;
    openModal(`<h2>${EDIT?'Editar persiana':'+ Persiana'}</h2><div id="bpStepBrand"><p class="muted">Selecione o fornecedor para continuar.</p><label class="field">SELECIONE A MARCA<select id="bpBrandChoice"><option value="">SELECIONE</option><option value="AMORIM">AMORIM</option>${isGestor()?'<option value="REQUINTE">REQUINTE</option>':''}</select></label><div class="actions" style="margin-top:14px"><button id="bpContinue" class="btn primary" disabled>CONTINUAR</button></div></div><div id="bpStepDetails" style="display:none"><p class="muted">Preencha as especificações do fornecedor selecionado.</p><div class="grid two"><label class="field">SELECIONE A MARCA<select id="bpBrand"><option value="">SELECIONE A MARCA</option><option value="AMORIM">AMORIM</option>${isGestor()?'<option value="REQUINTE">REQUINTE</option>':''}</select></label><label class="field">Modelo da persiana<select id="bpModel"><option value="">SELECIONE A MARCA PRIMEIRO</option></select></label><label class="field">Ambiente<input id="bpEnv" placeholder="Ex.: SALA"></label><label class="field">Coleção<select id="bpCollection"></select></label><label class="field">Cor<select id="bpColor"></select></label><label class="field" id="bpColorCodeWrap" style="display:none">Código da cor<input id="bpColorCode" placeholder="Digite o código da cor"></label><label class="field">Largura (cm)<input id="bpW" type="number" min="1"></label><label class="field">Altura (cm)<input id="bpH" type="number" min="1"></label><label class="field">Quantidade<input id="bpQty" type="number" min="1" step="1" value="1"></label><label class="field" id="bpCmdWrap">Lado do comando<select id="bpCmd"><option>DIREITO</option><option>ESQUERDO</option></select></label><div id="bpMultiCommands" style="grid-column:1/-1"></div><label class="field">Altura do comando (cm)<input id="bpCmdH" type="number" min="0" value="120"></label><label class="field">Acionamento<select id="bpDrive"><option value="MANUAL">MANUAL</option><option value="MOTORIZADO REQUINTE">MOTORIZADO REQUINTE</option><option value="MOTORIZADO WIFI">MOTORIZADO WIFI</option></select></label><label class="field" id="bpTubeWrap">Tubo / mecanismo<select id="bpTube">${tubeOptions()}</select></label><label class="field" id="bpBarWrap">Modelo da barra / bandô<select id="bpBar">${barOptions()}</select></label><label class="field" id="bpGuideWrap" style="display:none">GUIAS CAIXA BOX<select id="bpGuide"><option value="60MM">60 mm — R$ 48,00/m (custo)</option><option value="80MM">80 mm — R$ 65,00/m (custo)</option></select></label><label class="field" id="bpCfgWrap">Tipo de conjunto<select id="bpCfg">${configOptions()}</select></label><label class="field" id="bpAccWrap">Cor dos acessórios<select id="bpAccColor">${ACCESSORY_COLORS.map(x=>`<option>${esc(x)}</option>`).join('')}</select></label></div><div id="bpPreview" class="notice" style="margin-top:14px">Preencha as medidas para calcular.</div><div class="actions" style="margin-top:14px"><button id="bpBack" class="btn secondary">VOLTAR</button><button id="bpSave" class="btn primary">${EDIT?'SALVAR ALTERAÇÕES':'ADICIONAR PERSIANA AO ORÇAMENTO'}</button></div></div>`);
    const $id=id=>document.getElementById(id);
    const state={calc:null,parts:[]};
    $id('bpBrand').closest('.field').style.display='none';
    $id('bpBrandChoice').onchange=()=>{$id('bpContinue').disabled=!$id('bpBrandChoice').value;};
    $id('bpContinue').onclick=()=>{$id('bpBrand').value=$id('bpBrandChoice').value;$id('bpBrand').dispatchEvent(new Event('change'));$id('bpStepBrand').style.display='none';$id('bpStepDetails').style.display='block';};
    $id('bpBack').onclick=()=>{$id('bpStepDetails').style.display='none';$id('bpStepBrand').style.display='block';};
    const multi=$id('bpMultiCommands');
    multi.innerHTML='<div id="bpPartsDimensions"></div>';
    function readParts(){
      const n=($id('bpBrand').value==='AMORIM'&&$id('bpModel').value==='ROLÔ')?({SIMPLES:1,DUPLEX:2,TRIPLEX:3,QUADRIPLEX:4}[$id('bpCfg').value]||1):1;
      const container=$id('bpPartsDimensions');
      if(Number(container.dataset.count||0)!==n){
        const previous=state.parts;
        state.parts=Array.from({length:n},(_,i)=>previous[i]||{w:$id('bpW').value,h:$id('bpH').value,side:'DIREITO'});
        container.dataset.count=n;
        container.innerHTML=n>1?'<h3>MEDIDAS INDIVIDUAIS — DA ESQUERDA PARA A DIREITA</h3>'+state.parts.map((x,i)=>`<div class="card" style="padding:10px;margin:8px 0"><strong>PARTE ${i+1}</strong><div class="grid three"><label class="field">Largura (cm)<input type="number" min="1" id="bpPartW${i}" value="${esc(String(x.w||''))}"></label><label class="field">Altura (cm)<input type="number" min="1" id="bpPartH${i}" value="${esc(String(x.h||''))}"></label><label class="field">Comando<select id="bpPartSide${i}"><option ${x.side==='DIREITO'?'selected':''}>DIREITO</option><option ${x.side==='ESQUERDO'?'selected':''}>ESQUERDO</option></select></label></div><div id="bpPartArea${i}" class="muted"></div></div>`).join(''):'';
        container.querySelectorAll('input,select').forEach(el=>{el.addEventListener('input',refresh);el.addEventListener('change',refresh)});
      }
      if(n===1)return [{w:Number($id('bpW').value),h:Number($id('bpH').value),side:$id('bpCmd').value}];
      return Array.from({length:n},(_,i)=>({w:Number($id('bpPartW'+i)?.value||0),h:Number($id('bpPartH'+i)?.value||0),side:$id('bpPartSide'+i)?.value||'DIREITO'}));
    }
    function computeSet(item,model){
      const parts=readParts(),results=parts.map((part,i)=>{
        const tube=model==='CAIXA BOX'?boxSpecification(part.w).tube:model==='ROLÔ'?$id('bpTube').value:$id('bpTube').value;
        const r=blindCalc(model,item,{w:part.w,h:part.h,tube,bar:model==='CAIXA BOX'?boxSpecification(part.w).bar:$id('bpBar').value,guide:$id('bpGuide').value,config:'SIMPLES',drive:$id('bpDrive').value,brand:$id('bpBrand').value});
        return {part,tube,result:r,index:i};
      });
      if(results.some(x=>!x.result))return null;
      const extra=($id('bpBrand').value==='AMORIM' && model==='ROLÔ')?Number(CONJUNTOS[$id('bpCfg').value]||0):0;
      const p4=results.reduce((t,x)=>t+x.result.p4,0)+extra;
      const brand=$id('bpBrand').value;
      const cash=brand==='REQUINTE'?p4*.95:p4*.92;
      const p18=brand==='REQUINTE'?cash/.82:results.reduce((t,x)=>t+x.result.p18,0)+extra*p18Factor();
      const sum=k=>results.reduce((t,x)=>t+x.result[k],0);
      const alerts=results.flatMap(x=>x.result.alerts.map(a=>`PARTE ${x.index+1}: ${a}`));
      const info=uniq(results.flatMap(x=>x.result.info));
      results.forEach(x=>{const el=$id('bpPartArea'+x.index);if(el)el.textContent=`Área real: ${fixed(x.result.area)} m² | Área cobrada: ${fixed(x.result.billArea)} m² | Tubo: ${x.tube}`;});
      return {area:sum('area'),billArea:sum('billArea'),p4,cash,p18,alerts,info,parts:results.map(x=>({...x.part,area:x.result.area,billArea:x.result.billArea,tube:x.tube,alerts:x.result.alerts}))};
    }
    function selected(){ const model=$id('bpModel').value==='CAIXA BOX'?'ROLÔ':$id('bpModel').value;return selectedEntry(model,$id('bpCollection').value,$id('bpColor').value,$id('bpBrand').value); }
    function fillCollections(){const model=$id('bpModel').value==='CAIXA BOX'?'ROLÔ':$id('bpModel').value;const selected=!!model;for(const el of $id('bpCollection').closest('.grid').querySelectorAll('.field')){if(!el.querySelector('#bpModel'))el.style.display=selected?'':'none';} $id('bpCollection').innerHTML=selected?opt(currentCollections(model,$id('bpBrand').value)):'';fillColors();}
    function fillColors(){ const model=$id('bpModel').value==='CAIXA BOX'?'ROLÔ':$id('bpModel').value, collection=$id('bpCollection').value; $id('bpColor').innerHTML=opt(currentColors(model,collection,$id('bpBrand').value)); refresh(); }
    function refresh(){

      const model=$id('bpModel').value; const collection=$id('bpCollection').value; const item=selected();
      const n=($id('bpBrand').value==='AMORIM'&&model==='ROLÔ')?({SIMPLES:1,DUPLEX:2,TRIPLEX:3,QUADRIPLEX:4}[$id('bpCfg').value]||1):1;
      show('bpW',n===1);show('bpH',n===1);$id('bpW').closest('.field').style.display=n===1?'':'none';$id('bpH').closest('.field').style.display=n===1?'':'none';$id('bpCmdWrap').style.display=n===1?'':'none';
      show('bpColorCodeWrap', model==='HORIZONTAL 25MM');
      show('bpTubeWrap', (model==='ROLÔ'||model==='CAIXA BOX')&&$id('bpBrand').value==='AMORIM'); show('bpBarWrap', (model==='ROLÔ'||model==='CAIXA BOX')&&$id('bpBrand').value==='AMORIM');show('bpGuideWrap',model==='CAIXA BOX'&&$id('bpBrand').value==='AMORIM');
      if(model==='CAIXA BOX'){const spec=boxSpecification(Number($id('bpW').value||0));$id('bpTube').innerHTML=`<option value="${spec.tube}">${spec.tube}</option>`;$id('bpBar').innerHTML=`<option value="${spec.bar}">${spec.bar}</option>`;$id('bpTube').disabled=true;$id('bpBar').disabled=true;}else{$id('bpTube').disabled=false;$id('bpBar').disabled=false;if(!$id('bpTube').options.length||$id('bpTube').value==='52MM')$id('bpTube').innerHTML=tubeOptions();const bs=barsFor($id('bpTube').value);const prior=$id('bpBar').value;$id('bpBar').innerHTML=bs.map(x=>`<option>${esc(x.name)}</option>`).join('');if(bs.some(x=>x.name===prior))$id('bpBar').value=prior;}  show('bpCfgWrap', model==='ROLÔ'&&$id('bpBrand').value==='AMORIM'); show('bpAccWrap', model==='ROLÔ'&&$id('bpBrand').value==='AMORIM'); const dr=$id('bpDrive');if($id('bpBrand').value!=='REQUINTE'||!model.startsWith('ROLÔ')){dr.value='MANUAL';dr.disabled=true;}else dr.disabled=false;
      const result=item?computeSet(item,model):null;
      state.calc=result;
      if(!model){$id('bpPreview').innerHTML='Selecione primeiro o modelo da persiana.';return;} if(!item){ $id('bpPreview').innerHTML='Selecione a coleção.'; return; }
      if(!result){ $id('bpPreview').innerHTML=`<strong>${esc(model)}</strong><br>${esc(collection)}<br>${model==='HORIZONTAL 25MM'?'Informe o código da cor e as medidas.':'Informe as medidas para cálculo e alertas.'}`; return; }
      let html=`<strong>Área real:</strong> ${fixed(result.area)} m² • <strong>Área cobrada:</strong> ${fixed(result.billArea)} m²<br><strong>18x:</strong> ${money(result.p18)} • <strong>4x:</strong> ${money(result.p4)} • <strong>À vista:</strong> ${money(result.cash)}<br><strong style="color:#9b5d00">${VALIDATION_TEXT}</strong>`;
      if(result.alerts.length) html+=`<br><br><strong>Alertas:</strong><ul style="margin:6px 0 0 18px">${result.alerts.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
      if(result.info.length) html+=`<br><strong>Observações técnicas:</strong><ul style="margin:6px 0 0 18px">${result.info.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
      $id('bpPreview').innerHTML=html;
    }
    ['bpModel','bpCollection','bpColor','bpW','bpH','bpQty','bpCmd','bpCmdH','bpDrive','bpTube','bpBar','bpCfg','bpAccColor','bpColorCode','bpGuide'].forEach(id=>{ const el=$id(id); if(el){ el.oninput=refresh; el.onchange=refresh; } });
    ['bpW','bpH'].forEach(id=>{$id(id).addEventListener('change',()=>{if($id('bpModel').value==='ROLÔ'){$id('bpTube').value=autoTube(toM($id('bpW').value),toM($id('bpH').value));refresh();}})});    $id('bpBrand').onchange=()=>{
      const brand=$id('bpBrand').value;
      $id('bpModel').innerHTML='<option value="">SELECIONE O MODELO</option>'+opt(brand==='AMORIM'?['ROLÔ','ROMANA','CAIXA BOX']:brand==='REQUINTE'&&isGestor()?['ROLÔ SEM BANDÔ','ROLÔ COM BANDÔ','ROMANA','HORIZONTAL 25MM']:[]);
      fillCollections();
    };
 $id('bpModel').onchange=fillCollections; $id('bpCollection').onchange=fillColors; $id('bpColor').onchange=refresh; fillCollections();
    if(EDIT){ try{
      const b=EDIT, sp=b.amSpec||{}, cs=String(b.commandSide||'');
      const pick=re=>{const m=cs.match(re);return m?m[1].trim():'';};
      const setV=(id,v)=>{const el=$id(id);if(!el||v===undefined||v===null||v==='')return;v=String(v);if(el.tagName==='SELECT'&&![...el.options].some(o=>o.value===v)){const o=document.createElement('option');o.textContent=v;el.appendChild(o);}el.value=v;};
      const brand=b.brand||'AMORIM';
      $id('bpBrandChoice').value=brand;$id('bpBrand').value=brand;$id('bpBrand').dispatchEvent(new Event('change'));
      $id('bpStepBrand').style.display='none';$id('bpStepDetails').style.display='block';
      setV('bpModel',b.blindModel);fillCollections();
      setV('bpCollection',b.collection);fillColors();
      if(b.blindModel==='HORIZONTAL 25MM')setV('bpColorCode',b.color);else setV('bpColor',b.color);
      setV('bpEnv',b.environment);setV('bpQty',b.qty||1);setV('bpCmdH',sp.cmdH!=null?sp.cmdH:b.commandHeight);
      setV('bpAccColor',sp.acc||pick(/Acess[óo]rios:\s*([^•]+)/i));setV('bpGuide',sp.guide||pick(/Guias:\s*([^•]+)/i));
      setV('bpCfg',sp.cfg||pick(/Conjunto:\s*([^•]+)/i));
      const parts=Array.isArray(b.parts)&&b.parts.length?b.parts:[{w:b.width,h:b.height,side:'DIREITO'}];
      setV('bpW',parts[0].w||b.width);setV('bpH',parts[0].h||b.height);setV('bpCmd',parts[0].side);
      refresh();
      parts.forEach((x,i)=>{setV('bpPartW'+i,x.w);setV('bpPartH'+i,x.h);setV('bpPartSide'+i,x.side);});
      if(b.blindModel!=='CAIXA BOX'){setV('bpTube',sp.tube||pick(/Tubo:\s*([^•]+)/i));refresh();setV('bpBar',sp.bar||b.bando||pick(/Barra\/Band[ôo]:\s*([^•]+)/i));}
      setV('bpDrive',b.drive);
      refresh();
      $id('bpBack').style.display='none';
    }catch(err){console.error('Editar persiana',err);} }
    $id('bpSave').onclick=()=>{
      if($id('bpBrand').value==='REQUINTE'&&!isGestor())return alert('Acesso restrito ao gestor.');if($id('bpBrand').value==='AMORIM'&&!['ROLÔ','ROMANA','CAIXA BOX'].includes($id('bpModel').value))return alert('Selecione um modelo Amorim.');if($id('bpBrand').value==='AMORIM'&&$id('bpDrive').value!=='MANUAL')return alert('CONSULTAR NA PLATAFORMA DO FORNECEDOR.');const model=$id('bpModel').value, item=selected(), w=Number($id('bpW').value), h=Number($id('bpH').value), qty=Math.max(1,Number($id('bpQty').value||1));
      if(!item||!state.calc) return alert('Informe modelo, coleção, cor e medidas.');
      if($id('bpBrand').value==='REQUINTE' && state.calc.parts.some(part=>Number(item.maxWidthM)>0 && part.w/100>Number(item.maxWidthM)+1e-9))return alert('LARGURA MÁXIMA EXCEDIDA: este tecido permite até '+fixed(item.maxWidthM)+' m por peça. Ajuste a largura antes de adicionar.');if($id('bpBrand').value==='AMORIM' && state.calc.parts.some(part=>Number(item.maxWidthM||item.max)>0 && part.w/100>Number(item.maxWidthM||item.max)+1e-9))return alert('LARGURA MÁXIMA EXCEDIDA: o tecido escolhido permite até '+fixed(item.maxWidthM||item.max)+' m por peça.');
      const code=($id('bpColorCode').value||'').trim();
      if(model==='HORIZONTAL 25MM' && !code) return alert('Informe o código da cor.');
      const alerts=(state.calc.alerts||[]).slice();const sideList=(state.calc.parts||[]).map(x=>x.side);if((state.calc.parts||[]).some(x=>!(x.w>0&&x.h>0)))return alert('Informe largura e altura de todas as partes.');
      const notes=[...(state.calc.info||[]), VALIDATION_TEXT, ...alerts];
      const color=model==='HORIZONTAL 25MM'?code:$id('bpColor').value;
      const detail=[];
      if(model==='ROLÔ'||model==='CAIXA BOX'){if(model==='CAIXA BOX')detail.push(`Guias: ${$id('bpGuide').value}`);detail.push(`Tubo: ${$id('bpTube').value}`); detail.push(`Barra/Bandô: ${$id('bpBar').value}`); detail.push(`Conjunto: ${$id('bpCfg').value}`); detail.push(`Acessórios: ${$id('bpAccColor').value}`); }
      draft.blinds=draft.blinds||[];
      const NEWB=({
        id:EDIT?EDIT.id:uid(), inventoryId:(availableInventory().find(x=>x.supplier===$id('bpBrand').value&&x.model===(model==='CAIXA BOX'?'ROLÔ':model)&&x.collection===item.collection&&x.color===(model==='HORIZONTAL 25MM'?'CÓDIGO DIGITÁVEL':$id('bpColor').value))?.id||''), environment:$id('bpEnv').value.trim()||'PERSIANA',
        brand:$id('bpBrand').value,blindModel:model, collection:item.collection, model:`${model} • ${item.collection}`, color,
        bando:(model==='ROLÔ'||model==='CAIXA BOX') ? $id('bpBar').value : '', width:state.calc.parts?.[0]?.w||w, height:state.calc.parts?.[0]?.h||h, parts:state.calc.parts, qty,
        area:state.calc.area, billArea:state.calc.billArea, commandSide:`${sideList.map((x,i)=>`PARTE ${i+1}: ${x}`).join(' / ')} • ALT. ${Number($id('bpCmdH').value||0)} CM${detail.length?` • ${detail.join(' • ')}`:''}`,
        commandHeight:Number($id('bpCmdH').value||0), drive:$id('bpDrive').value, notes, alerts, validationRequired:true, validationText:VALIDATION_TEXT,
        p18:state.calc.p18, p4:state.calc.p4, cash:state.calc.cash, cost:Number(item.cost||0), markup:100,
        perM2P18:state.calc.billArea?state.calc.p18/state.calc.billArea:0, perM2P4:state.calc.billArea?state.calc.p4/state.calc.billArea:0, perM2Cash:state.calc.billArea?state.calc.cash/state.calc.billArea:0,
        sourceSku:availableInventory().find(x=>x.supplier===$id('bpBrand').value&&x.model===(model==='CAIXA BOX'?'ROLÔ':model)&&x.collection===item.collection&&x.color===(model==='HORIZONTAL 25MM'?'CÓDIGO DIGITÁVEL':$id('bpColor').value))?.sku||'',
        amSpec:{tube:$id('bpTube').value,bar:$id('bpBar').value,cfg:$id('bpCfg').value,acc:$id('bpAccColor').value,guide:$id('bpGuide').value,cmdH:Number($id('bpCmdH').value||0)}
      });
      const at=EDIT?draft.blinds.findIndex(x=>x.id===EDIT.id):-1;
      if(at>=0)draft.blinds[at]=NEWB;else draft.blinds.push(NEWB);
      closeModal(); renderQuote();
    };
  };

  const oldLoad=loadCloud; loadCloud=async function(){ await oldLoad(); seedInventory(); if(isGestor()) queueSave(); };
  const oldSet=setView; setView=function(id){
    if(id==='blindInventoryAmorim'||id==='blindInventoryRequinte'){
      if(!isGestor())return alert('Somente gestor pode acessar este estoque.');
      activeBlindSupplier=id==='blindInventoryRequinte'?'REQUINTE':'AMORIM';
      oldSet(id); ensureView();
      document.querySelectorAll('.view').forEach(v=>v.classList.remove('active','print-target'));
      document.getElementById('view-blindInventory')?.classList.add('active');
      document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.view===id));
      renderBlindInventory();return;
    }
    oldSet(id);if(id==='blindInventory')renderBlindInventory();
  };
  ensureView(); seedInventory(); bindBlindButton(); setTimeout(()=>{ try{renderNav();}catch(_){} bindBlindButton(); },50);
  document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{ ensureView(); seedInventory(); try{renderNav();}catch(_){} bindBlindButton(); },250));
})();
