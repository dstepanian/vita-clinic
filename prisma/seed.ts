import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const hash = (pw: string) => bcrypt.hashSync(pw, 10);

  // ── Staff ──────────────────────────────────────────────
  const admin = await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      passwordHash: hash("admin123"),
      firstName: "Արմինե",
      lastName: "Հակոբյան",
      role: "ADMIN",
      phone: "+374 91 000001",
    },
  });

  const doctor1 = await prisma.user.upsert({
    where: { username: "doctor" },
    update: {},
    create: {
      username: "doctor",
      passwordHash: hash("doctor123"),
      firstName: "Գևորգ",
      lastName: "Սարգսյան",
      role: "DOCTOR",
      specialty: "Թերապևտ",
      phone: "+374 91 000002",
    },
  });

  const doctor2 = await prisma.user.upsert({
    where: { username: "kardiolog" },
    update: {},
    create: {
      username: "kardiolog",
      passwordHash: hash("doctor123"),
      firstName: "Անահիտ",
      lastName: "Մկրտչյան",
      role: "DOCTOR",
      specialty: "Սրտաբան",
      phone: "+374 91 000003",
    },
  });

  const doctor3 = await prisma.user.upsert({
    where: { username: "mankabuyzh" },
    update: {},
    create: {
      username: "mankabuyzh",
      passwordHash: hash("doctor123"),
      firstName: "Լիլիթ",
      lastName: "Գրիգորյան",
      role: "DOCTOR",
      specialty: "Մանկաբույժ",
      phone: "+374 91 000004",
    },
  });

  await prisma.user.upsert({
    where: { username: "reception" },
    update: {},
    create: {
      username: "reception",
      passwordHash: hash("reception123"),
      firstName: "Մարիամ",
      lastName: "Ավագյան",
      role: "RECEPTIONIST",
      phone: "+374 91 000005",
    },
  });

  // ── Services (price list, AMD) ─────────────────────────
  const serviceCount = await prisma.service.count();
  if (serviceCount === 0) {
    await prisma.service.createMany({
      data: [
        { name: "Թերապևտի խորհրդատվություն", category: "Խորհրդատվություն", price: 10000 },
        { name: "Սրտաբանի խորհրդատվություն", category: "Խորհրդատվություն", price: 12000 },
        { name: "Մանկաբույժի խորհրդատվություն", category: "Խորհրդատվություն", price: 10000 },
        { name: "Կրկնակի այց", category: "Խորհրդատվություն", price: 5000 },
        { name: "ԷՍԳ (Էլեկտրասրտագրություն)", category: "Ախտորոշում", price: 5000 },
        { name: "ԷխոՍԳ (Սրտի ուլտրաձայնային)", category: "Ախտորոշում", price: 15000 },
        { name: "Որովայնի ՈւՁՀ", category: "Ախտորոշում", price: 12000 },
        { name: "Ներերակային ներարկում", category: "Պրոցեդուրա", price: 3000 },
        { name: "Միջմկանային ներարկում", category: "Պրոցեդուրա", price: 1500 },
        { name: "Կաթիլային ներարկում", category: "Պրոցեդուրա", price: 6000 },
        { name: "Վիրակապություն", category: "Պրոցեդուրա", price: 3000 },
        { name: "Տնային այց", category: "Այլ", price: 20000 },
      ],
    });
  }

  // ── Lab test types ─────────────────────────────────────
  const labCount = await prisma.labTestType.count();
  if (labCount === 0) {
    await prisma.labTestType.createMany({
      data: [
        { name: "Հեմոգլոբին", unit: "գ/լ", refRange: "120–160", price: 1000, category: "Արյան ընդհանուր" },
        { name: "Էրիթրոցիտներ", unit: "10¹²/լ", refRange: "3.8–5.5", price: 1000, category: "Արյան ընդհանուր" },
        { name: "Լեյկոցիտներ", unit: "10⁹/լ", refRange: "4.0–9.0", price: 1000, category: "Արյան ընդհանուր" },
        { name: "Թրոմբոցիտներ", unit: "10⁹/լ", refRange: "150–400", price: 1000, category: "Արյան ընդհանուր" },
        { name: "ԷՆԱ", unit: "մմ/ժ", refRange: "2–15", price: 800, category: "Արյան ընդհանուր" },
        { name: "Գլյուկոզա", unit: "մմոլ/լ", refRange: "3.9–6.1", price: 1500, category: "Կենսաքիմիա" },
        { name: "Ընդհանուր խոլեստերին", unit: "մմոլ/լ", refRange: "3.0–5.2", price: 1500, category: "Կենսաքիմիա" },
        { name: "ԱԼՏ", unit: "Մ/լ", refRange: "0–41", price: 1500, category: "Կենսաքիմիա" },
        { name: "ԱՍՏ", unit: "Մ/լ", refRange: "0–40", price: 1500, category: "Կենսաքիմիա" },
        { name: "Կրեատինին", unit: "մկմոլ/լ", refRange: "62–106", price: 1500, category: "Կենսաքիմիա" },
        { name: "Միզանյութ", unit: "մմոլ/լ", refRange: "2.8–7.2", price: 1500, category: "Կենսաքիմիա" },
        { name: "Մեզի ընդհանուր քննություն", unit: "", refRange: "", price: 2000, category: "Մեզ" },
      ],
    });
  }

  // ── Inventory ──────────────────────────────────────────
  const invCount = await prisma.inventoryItem.count();
  if (invCount === 0) {
    await prisma.inventoryItem.createMany({
      data: [
        { name: "Պարացետամոլ 500մգ", category: "Դեղորայք", unit: "տուփ", quantity: 40, minQuantity: 10 },
        { name: "Նատրիումի քլորիդ 0.9% 500մլ", category: "Դեղորայք", unit: "շիշ", quantity: 25, minQuantity: 15 },
        { name: "Միանգամյա ներարկիչ 5մլ", category: "Ծախսանյութ", unit: "հատ", quantity: 300, minQuantity: 100 },
        { name: "Ձեռնոց լատեքսային (M)", category: "Ծախսանյութ", unit: "զույգ", quantity: 150, minQuantity: 100 },
        { name: "Բինտ ստերիլ 7սմ", category: "Ծախսանյութ", unit: "հատ", quantity: 8, minQuantity: 20 },
        { name: "Սպիրտային անձեռոցիկ", category: "Ծախսանյութ", unit: "հատ", quantity: 500, minQuantity: 200 },
      ],
    });
  }

  // ── Sample patients ────────────────────────────────────
  const patientCount = await prisma.patient.count();
  if (patientCount === 0) {
    const p1 = await prisma.patient.create({
      data: {
        cardNumber: 1001,
        firstName: "Արամ",
        lastName: "Պետրոսյան",
        middleName: "Վահանի",
        dob: new Date("1975-03-14"),
        gender: "MALE",
        phone: "+374 93 111222",
        address: "ք. Երևան, Կոմիտասի 45",
        bloodType: "A+",
        chronic: "Զարկերակային գերճնշում",
      },
    });
    const p2 = await prisma.patient.create({
      data: {
        cardNumber: 1002,
        firstName: "Սոնա",
        lastName: "Հարությունյան",
        dob: new Date("1988-11-02"),
        gender: "FEMALE",
        phone: "+374 94 333444",
        address: "ք. Երևան, Բաղրամյան 12",
        allergies: "Պենիցիլին",
      },
    });
    const p3 = await prisma.patient.create({
      data: {
        cardNumber: 1003,
        firstName: "Դավիթ",
        lastName: "Կարապետյան",
        dob: new Date("2015-06-20"),
        gender: "MALE",
        phone: "+374 95 555666",
        address: "ք. Աբովյան, Հանրապետության 3",
      },
    });

    // A couple of appointments today
    const today = new Date();
    const at = (h: number, m = 0) =>
      new Date(today.getFullYear(), today.getMonth(), today.getDate(), h, m);

    await prisma.appointment.createMany({
      data: [
        { patientId: p1.id, doctorId: doctor2.id, startsAt: at(10, 0), duration: 30, status: "SCHEDULED", reason: "Ճնշման հսկողություն" },
        { patientId: p2.id, doctorId: doctor1.id, startsAt: at(11, 30), duration: 30, status: "SCHEDULED", reason: "Ընդհանուր զննում" },
        { patientId: p3.id, doctorId: doctor3.id, startsAt: at(15, 0), duration: 30, status: "SCHEDULED", reason: "Պրոֆիլակտիկ այց" },
      ],
    });
  }

  // ── ICD-10 common primary-care subset ──────────────────
  const icdCount = await prisma.icdCode.count();
  if (icdCount === 0) {
    await prisma.icdCode.createMany({
      data: [
        { code: "J00", name: "Սուր ռինոֆարինգիտ (հարբուխ)" },
        { code: "J02.9", name: "Սուր ֆարինգիտ" },
        { code: "J03.9", name: "Սուր տոնզիլիտ (անգինա)" },
        { code: "J04.0", name: "Սուր լարինգիտ" },
        { code: "J06.9", name: "Վերին շնչուղիների սուր վարակ" },
        { code: "J11", name: "Գրիպ" },
        { code: "J20.9", name: "Սուր բրոնխիտ" },
        { code: "J18.9", name: "Թոքաբորբ" },
        { code: "J30.1", name: "Ալերգիկ ռինիտ (փոշեկիր)" },
        { code: "J45", name: "Բրոնխային ասթմա" },
        { code: "H66.9", name: "Միջին ականջի բորբոքում (օտիտ)" },
        { code: "H10.9", name: "Կոնյուկտիվիտ" },
        { code: "I10", name: "Էսենցիալ (առաջնային) գերճնշում" },
        { code: "I11.9", name: "Հիպերտոնիկ սրտային հիվանդություն" },
        { code: "I20.9", name: "Ստենոկարդիա" },
        { code: "I25.9", name: "Սրտի իշեմիկ հիվանդություն" },
        { code: "I48", name: "Նախասրտերի ֆիբրիլյացիա" },
        { code: "I50.9", name: "Սրտային անբավարարություն" },
        { code: "I63.9", name: "Ուղեղի ինֆարկտ (ինսուլտ)" },
        { code: "I83.9", name: "Ստորին վերջույթների վարիկոզ" },
        { code: "E03.9", name: "Հիպոթիրեոզ" },
        { code: "E05.9", name: "Թիրեոտոքսիկոզ" },
        { code: "E10", name: "Շաքարային դիաբետ, 1-ին տիպ" },
        { code: "E11", name: "Շաքարային դիաբետ, 2-րդ տիպ" },
        { code: "E66.9", name: "Ճարպակալում" },
        { code: "E78.5", name: "Հիպերլիպիդեմիա" },
        { code: "D50.9", name: "Երկաթդեֆիցիտային անեմիա" },
        { code: "K21.0", name: "Գաստրոէզոֆագեալ ռեֆլյուքս (ԳԷՌՀ)" },
        { code: "K29.7", name: "Գաստրիտ" },
        { code: "K25.9", name: "Ստամոքսի խոց" },
        { code: "K58.9", name: "Գրգռված աղիքի համախտանիշ" },
        { code: "K59.0", name: "Փորկապություն" },
        { code: "A09", name: "Վարակային գաստրոէնտերիտ" },
        { code: "K80.2", name: "Լեղապարկի քարեր" },
        { code: "N10", name: "Սուր պիելոնեֆրիտ" },
        { code: "N30.0", name: "Սուր ցիստիտ" },
        { code: "N20.0", name: "Երիկամի քարեր" },
        { code: "N39.0", name: "Միզուղիների վարակ" },
        { code: "M54.5", name: "Գոտկային ցավ" },
        { code: "M54.2", name: "Պարանոցային ցավ" },
        { code: "M17.9", name: "Ծնկան հոդի արթրոզ (գոնարթրոզ)" },
        { code: "M15.9", name: "Պոլիարթրոզ" },
        { code: "M10.9", name: "Հոդատապ (պոդագրա)" },
        { code: "M79.6", name: "Վերջույթների ցավ" },
        { code: "G43.9", name: "Միգրեն" },
        { code: "G44.2", name: "Լարվածության գլխացավ" },
        { code: "G47.0", name: "Անքնություն" },
        { code: "R42", name: "Գլխապտույտ" },
        { code: "F41.1", name: "Ընդհանրացված տագնապային խանգարում" },
        { code: "F32.9", name: "Դեպրեսիվ դրվագ" },
        { code: "L20.9", name: "Ատոպիկ դերմատիտ" },
        { code: "L50.9", name: "Եղնջացան" },
        { code: "B01.9", name: "Ջրծաղիկ" },
        { code: "B27.9", name: "Ինֆեկցիոն մոնոնուկլեոզ" },
        { code: "A38", name: "Քութեշ (սկարլատինա)" },
        { code: "B05.9", name: "Կարմրուկ" },
        { code: "R50.9", name: "Տենդ, չճշտված" },
        { code: "R10.4", name: "Որովայնային ցավ" },
        { code: "R05", name: "Հազ" },
        { code: "R51", name: "Գլխացավ" },
        { code: "Z00.0", name: "Ընդհանուր բժշկական զննում" },
        { code: "Z23", name: "Պատվաստում" },
      ],
    });
  }

  // ── Common medications ─────────────────────────────────
  const medCount = await prisma.medication.count();
  if (medCount === 0) {
    await prisma.medication.createMany({
      data: [
        "Պարացետամոլ 500մգ", "Իբուպրոֆեն 400մգ", "Ասպիրին 100մգ", "Անալգին 500մգ",
        "Նիմեսուլիդ 100մգ", "Դիկլոֆենակ 50մգ", "Կետոպրոֆեն 100մգ",
        "Ամոքսիցիլին 500մգ", "Ամոքսիցիլին/Կլավուլանատ 875/125մգ", "Ազիթրոմիցին 500մգ",
        "Ցեֆտրիաքսոն 1գ", "Ցիպրոֆլօքսացին 500մգ", "Կլարիթրոմիցին 500մգ",
        "Դոքսիցիկլին 100մգ", "Մետրոնիդազոլ 500մգ", "Նիտրոֆուրանտոին 100մգ",
        "Ամլոդիպին 5մգ", "Ամլոդիպին 10մգ", "Լիզինոպրիլ 10մգ", "Էնալապրիլ 10մգ",
        "Լոսարտան 50մգ", "Վալսարտան 80մգ", "Բիսոպրոլոլ 5մգ", "Մետոպրոլոլ 50մգ",
        "Ինդապամիդ 2.5մգ", "Հիդրոքլորթիազիդ 25մգ", "Ֆուրոսեմիդ 40մգ",
        "Ատորվաստատին 20մգ", "Ռոզուվաստատին 10մգ", "Կլոպիդոգրել 75մգ",
        "Մետֆորմին 500մգ", "Մետֆորմին 1000մգ", "Գլիկլազիդ 60մգ", "Ինսուլին գլարգին",
        "Լևոթիրոքսին 50մկգ", "Լևոթիրոքսին 100մկգ",
        "Օմեպրազոլ 20մգ", "Պանտոպրազոլ 40մգ", "Էզոմեպրազոլ 20մգ",
        "Դոմպերիդոն 10մգ", "Մետոկլոպրամիդ 10մգ", "Դրոտավերին (Նո-շպա) 40մգ",
        "Սիմեթիկոն 40մգ", "Լոպերամիդ 2մգ", "Լակտուլոզա օշարակ",
        "Ցետիրիզին 10մգ", "Լորատադին 10մգ", "Դեզլորատադին 5մգ", "Ֆեքսոֆենադին 120մգ",
        "Սալբուտամոլ ինհալատոր", "Բուդեսոնիդ ինհալատոր", "Մոնտելուկաստ 10մգ",
        "Ամբրոքսոլ 30մգ", "Ացետիլցիստեին 200մգ", "Բրոմհեքսին 8մգ",
        "Քսիլոմետազոլին քթի կաթիլներ", "Ծովի ջուր քթի սփրեյ",
        "Վիտամին D3 2000ՄՄ", "Վիտամին B12 500մկգ", "Ֆոլաթթու 5մգ",
        "Երկաթի պատրաստուկ (Սորբիֆեր)", "Մագնեզիում B6", "Կալցիում D3",
        "Օմեգա-3 1000մգ", "Մելատոնին 3մգ",
        "Պրեդնիզոլոն 5մգ", "Դեքսամետազոն 4մգ/մլ",
        "Դիազեպամ 5մգ", "Ալպրազոլամ 0.5մգ",
      ].map((name) => ({ name })),
    });
  }

  // ── Visit templates ────────────────────────────────────
  const tplCount = await prisma.visitTemplate.count();
  if (tplCount === 0) {
    await prisma.visitTemplate.createMany({
      data: [
        {
          name: "ՍՇՎՀ (մրսածություն)",
          specialty: "Թերապևտ",
          complaint: "Քթահոսություն, կոկորդի ցավ, հազ, ընդհանուր թուլություն",
          examination: "Ըմպանը հիպերեմիկ, քթային շնչառությունը դժվարացած։ Թոքերում՝ վեզիկուլյար շնչառություն, խզզոցներ չկան։ Սրտի տոները՝ ռիթմիկ։",
          diagnosis: "Վերին շնչուղիների սուր վարակ",
          icdCode: "J06.9",
          treatment: "Առատ տաք ըմպելիք, հանգիստ։ Ջերմության դեպքում՝ պարացետամոլ 500մգ։ Քթի լվացում աղաջրով։ Կրկնայց 5-7 օրից՝ վատթարացման դեպքում։",
        },
        {
          name: "Զարկերակային գերճնշման հսկողություն",
          specialty: "Սրտաբան",
          complaint: "Պարբերական գլխացավ, ճնշման բարձրացում",
          examination: "Սրտի տոները՝ ռիթմիկ, շեշտված II տոն աորտայի վրա։ Այտուցներ չկան։",
          diagnosis: "Էսենցիալ (առաջնային) գերճնշում",
          icdCode: "I10",
          treatment: "Ճնշման ամենօրյա ինքնահսկողություն՝ օրագրով։ Աղի սահմանափակում մինչև 5գ/օր։ Նշանակված դեղորայքի կանոնավոր ընդունում։ Կրկնայց 1 ամսից։",
        },
        {
          name: "Երեխայի պրոֆիլակտիկ զննում",
          specialty: "Մանկաբույժ",
          complaint: "Գանգատներ չկան, պլանային զննում",
          examination: "Ընդհանուր վիճակը՝ բավարար։ Մաշկը՝ մաքուր։ Ըմպանը՝ հանգիստ։ Թոքերում՝ մանկական շնչառություն։ Որովայնը՝ փափուկ, անցավ։",
          diagnosis: "Ընդհանուր բժշկական զննում",
          icdCode: "Z00.0",
          treatment: "Տարիքին համապատասխան ռեժիմ և սնուցում։ Պատվաստումային օրացույցի հսկողություն։",
        },
      ],
    });
  }

  // ── Sample insurers ────────────────────────────────────
  const insCount = await prisma.insurer.count();
  if (insCount === 0) {
    await prisma.insurer.createMany({
      data: [
        { name: "Նաիրի Իշուրանս", phone: "+374 10 590001" },
        { name: "Ինգո Արմենիա", phone: "+374 10 590002" },
        { name: "Ռոսգոսստրախ Արմենիա", phone: "+374 10 590003" },
      ],
    });
  }

  console.log("Seed completed:", { admin: admin.username });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
