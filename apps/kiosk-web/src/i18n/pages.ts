import type { LocalizedText } from "@/types/catalog";

/** Long-form page copy (editable via the admin CMS in a later phase). */
export interface PageSection {
  heading: LocalizedText;
  body: LocalizedText[];
}
export interface PageContent {
  eyebrow: LocalizedText;
  title: LocalizedText;
  intro: LocalizedText;
  sections: PageSection[];
  faq?: { q: LocalizedText; a: LocalizedText }[];
}

const L = (en: string, mn: string): LocalizedText => ({ en, mn });

export const ABOUT: PageContent = {
  eyebrow: L("About", "Бидний тухай"),
  title: L("About ATELIER", "ATELIER гэж юу вэ?"),
  intro: L(
    "ATELIER is a new kind of shopping space where technology, design and commerce meet. Without touching a shared screen, you can view products in 3D, choose them and add them to your cart using only the movement of your hands.",
    "ATELIER бол технологи, дизайн, худалдааг нэгтгэсэн шинэ төрлийн худалдааны орчин юм. Та нийтийн дэлгэцэд хүрэх шаардлагагүйгээр зөвхөн гарынхаа хөдөлгөөнөөр бүтээгдэхүүнийг гурван хэмжээст байдлаар үзэж, сонгож, сагсандаа нэмэх боломжтой.",
  ),
  sections: [
    {
      heading: L("Why we created ATELIER", "Бид яагаад ATELIER-ийг бүтээсэн бэ?"),
      body: [
        L(
          "Touchscreens in shopping centres and service points are touched by hundreds of people every day, one after another. We wanted to reduce the need to touch these shared surfaces and build a kiosk that responds to natural hand movement instead.",
          "Худалдааны төв, үйлчилгээний газруудад байрлах мэдрэгчтэй дэлгэцэнд өдөр бүр олон зуун хүн ээлж дараалан хүрдэг. Бид ийм нийтийн гадаргуутай хүрэлцэх шаардлагыг багасгаж, оронд нь хүний байгалийн гарын хөдөлгөөнд хариу үйлдэл үзүүлдэг киоск бүтээхийг зорьсон.",
        ),
        L(
          "We also believe a customer should see more than a single photo: every side of a product, up close, with its colours and options side by side. That is why every product on ATELIER is shown as a real-time 3D model.",
          "Мөн худалдан авагч бүтээгдэхүүнийг ганц зургаар бус, бүх талаас нь эргүүлж, ойртуулан харж, өнгө болон хувилбаруудыг нь шууд харьцуулж үзэх ёстой гэж бид үздэг. Тиймээс ATELIER дээрх бүтээгдэхүүн бүр бодит цагийн 3D загвараар харагдана.",
        ),
      ],
    },
    {
      heading: L("Our vision", "Алсын хараа"),
      body: [
        L(
          "A digital shopping environment where people explore and choose products through natural gestures rather than buttons and touchscreens.",
          "Хүмүүс бүтээгдэхүүнийг товчлуур, мэдрэгчтэй дэлгэцээр бус, байгалийн дохио зангаагаар судалж, сонгодог дижитал худалдааны орчныг бий болгох.",
        ),
      ],
    },
    {
      heading: L("Our mission", "Эрхэм зорилго"),
      body: [
        L(
          "Use touchless control and real-time 3D to make shopping more hygienic, accessible to everyone, innovative and genuinely enjoyable.",
          "Хүрэлцэхгүй удирдлага болон бодит цагийн 3D дүрслэлийн тусламжтайгаар худалдан авалтыг илүү эрүүл ахуйтай, хүн бүрд хүртээмжтэй, шинэлэг бөгөөд сонирхолтой туршлага болгох.",
        ),
      ],
    },
    {
      heading: L("Our values", "Бидний үнэт зүйлс"),
      body: [
        L("Innovation: we bring new technology closer to everyday needs.", "Инноваци: шинэ технологийг хүмүүсийн өдөр тутмын хэрэгцээнд ойртуулна."),
        L("Hygiene: we reduce unnecessary contact with shared public surfaces.", "Эрүүл ахуй: нийтийн гадаргуутай шаардлагагүй хүрэлцэх явдлыг багасгана."),
        L("Trust: prices and product details are shown openly, together with their sources.", "Итгэл: үнэ болон бүтээгдэхүүний мэдээллийг эх сурвалжтай нь ил тод харуулна."),
        L("Experience: shopping should feel simple, pleasant and memorable.", "Туршлага: худалдан авалтыг энгийн, тааламжтай, сэтгэлд үлдэхүйц болгоно."),
        L("Accessibility: anyone can use it easily, whatever their age or experience.", "Хүртээмж: нас, туршлагаас үл хамааран хэн бүхэн хялбар ашиглах боломжтой байна."),
        L("Responsibility: privacy and personal information always come first.", "Хариуцлага: хэрэглэгчийн нууцлал, хувийн мэдээллийг үргэлж нэн тэргүүнд хамгаална."),
      ],
    },
    {
      heading: L("The technology", "Ашигласан технологи"),
      body: [
        L(
          "ATELIER runs in a web browser. Products are drawn in real-time 3D with Three.js, and hands are recognised with Google's MediaPipe Hand Landmarker. All hand-tracking happens inside the kiosk's browser, so camera images are never sent anywhere.",
          "ATELIER нь вэб хөтөч дээр ажилладаг систем юм. Бүтээгдэхүүнийг Three.js ашиглан бодит цагийн 3D-ээр дүрсэлж, гарын хөдөлгөөнийг Google-ийн MediaPipe Hand Landmarker технологиор таньдаг. Гар таних бүх боловсруулалт киоскийн хөтөч дотор явагддаг тул камерын дүрс хаашаа ч илгээгддэггүй.",
        ),
      ],
    },
    {
      heading: L("A note on health and hygiene", "Эрүүл ахуйн тухай тодруулга"),
      body: [
        L(
          "Touching shared public surfaces less often can support good hygiene habits. Touchless control is not a medical safeguard, however, and it does not guarantee protection from infection.",
          "Нийтийн гадаргуутай хүрэлцэх давтамжийг багасгах нь эрүүл ахуйн зөв дадлыг дэмжих нэг арга юм. Гэхдээ хүрэлцэхгүй удирдлага нь эмнэлгийн хамгаалалтын хэрэгсэл биш бөгөөд халдвараас бүрэн сэргийлнэ гэсэн баталгаа өгөхгүй.",
        ),
      ],
    },
  ],
};

export const HOW: PageContent = {
  eyebrow: L("Touchless shopping", "Хүрэлцэхгүй худалдаа"),
  title: L("How it works", "Хэрхэн ажилладаг вэ?"),
  intro: L(
    "Eight steps, from raising your hand to confirming your order.",
    "Гараа өргөхөөс эхлээд захиалгаа баталгаажуулах хүртэлх найман алхам.",
  ),
  sections: [
    { heading: L("1. The camera turns on", "1. Камер асна"), body: [L("If camera permission was granted when the kiosk was set up, the camera starts automatically. The status light in the top menu shows whether it is on.", "Киоскийг тохируулах үед камер ашиглах зөвшөөрөл өгсөн бол камер автоматаар асна. Камер асаалттай эсэхийг дээд цэсний төлөвийн гэрлээс харж болно.")] },
    { heading: L("2. Your hand is detected", "2. Гарыг илрүүлнэ"), body: [L("MediaPipe Hand Landmarker finds up to two hands in the camera image and locates 21 points on each. All of this runs inside the browser.", "MediaPipe Hand Landmarker технологи камерын дүрснээс хоёр хүртэлх гарыг олж, гар тус бүрийн 21 цэгийг тодорхойлно. Энэ бүх боловсруулалт хөтөч дотроо явагдана.")] },
    { heading: L("3. Gestures are recognised", "3. Дохиог таньна"), body: [L("The positions of those points are smoothed and passed through thresholds and a state machine, which turn them into gestures that work like a mouse: point, click, drag, back, scroll, zoom, swipe and pause.", "Гарын цэгүүдийн байрлалыг тогтворжуулж, босго утга болон төлөвийн машин ашиглан хулгана шиг ажиллах дохио болгоно: заах, товших, чирэх, буцах, гүйлгэх, томруулах, шудрах, түр зогсоох.")] },
    { heading: L("4. The virtual cursor", "4. Виртуал курсор"), body: [L("Your index finger moves a ring on the screen. The ring shrinks as you close your hand, glows over something you can select, and snaps to a button that is very close. Raise your index and middle finger and move your hand up or down to scroll. Only the thumb, index and middle finger count; the other two fingers can do anything.", "Долоовор хуруу тань дэлгэц дээрх цагирагийг хөдөлгөнө. Гараа атгах үед цагираг жижгэрч, сонгож болох зүйл дээр гэрэлтэж, маш ойрхон товч руу татагдана. Долоовор, дунд хуруугаа гаргаад гараа дээш, доош хөдөлгөвөл хуудас гүйнэ. Зөвхөн эрхий, долоовор, дунд хурууг таньдаг тул бусад хуруу ямар ч байрлалтай байж болно.")] },
    { heading: L("5. Handling the 3D product", "5. 3D бүтээгдэхүүнтэй харилцах"), body: [L("Close your hand over a product and move it to turn the product. Open your hand to let go. Point both index fingers and pull them apart to zoom in.", "Бүтээгдэхүүн дээр гараа атгаад хөдөлгөхөд бүтээгдэхүүн эргэнэ, гараа дэлгэхэд суллагдана. Хоёр гарын долоовор хуруугаа гаргаад холдуулбал томорно.")] },
    { heading: L("6. Choosing a product", "6. Бүтээгдэхүүн сонгох"), body: [L("Swipe your open hand left or right to move through a category, or point at a product in the list below and close your hand.", "Дэлгэсэн гараа зүүн, баруун тийш шударч ангиллын бүтээгдэхүүнүүдийг гүйлгэнэ. Эсвэл доорх жагсаалтаас хүссэн бүтээгдэхүүн рүүгээ заагаад гараа атгана.")] },
    { heading: L("7. The cart", "7. Сагс"), body: [L("Point at “Add to Cart” and close your hand to add a product. When you walk away, the cart empties automatically so the next visitor starts fresh.", "“Сагсанд нэмэх” товч руу заагаад гараа атгаж бүтээгдэхүүнээ сагсална. Таныг киоскоос холдоход дараагийн хэрэглэгчид зориулж сагс автоматаар хоослогдоно.")] },
    { heading: L("8. Secure payment", "8. Аюулгүй төлбөр"), body: [L("You will pay by scanning a QPay QR code with your own phone and enter personal details on your phone, not on the shared screen. (This arrives in the next, commerce phase.)", "Төлбөрөө өөрийн утсаар QPay QR код уншуулж төлөх ба хувийн мэдээллээ нийтийн дэлгэцэд бус, өөрийн утсандаа оруулна. (Энэ боломж худалдааны дараагийн шатанд нэмэгдэнэ.)")] },
  ],
};

export const HELP: PageContent = {
  eyebrow: L("Help & Support", "Тусламж ба дэмжлэг"),
  title: L("Help & Support", "Тусламж ба дэмжлэг"),
  intro: L(
    "Here you can find out how to use ATELIER, how your information is protected, and the answers to common questions. If you cannot find an answer, ask a store associate or contact us with the form below.",
    "Энэ хэсгээс ATELIER-ийг хэрхэн ашиглах, таны мэдээллийг хэрхэн хамгаалдаг болон түгээмэл асуултын хариултыг олох боломжтой. Хэрэв хариултаа олохгүй бол дэлгүүрийн ажилтанд хандах эсвэл доорх маягтаар бидэнтэй холбогдоорой.",
  ),
  sections: [
    {
      heading: L("Getting started", "Эхлэхдээ"),
      body: [
        L(
          "Stand 60–120 cm in front of the screen. Switch on the gesture button in the top menu: the camera turns on and starts recognising your hand. Point your index finger at the screen and a small ring appears that follows your finger.",
          "Дэлгэцийн өмнө 60–120 см зайд зогсоно уу. Дээд цэсний дохионы товчийг идэвхжүүлэхэд камер асч, таны гарыг таньж эхэлнэ. Долоовор хуруугаа дэлгэц рүү чиглүүлэхэд дэлгэц дээр жижиг цагираг гарч ирж, хурууны тань хөдөлгөөнийг дагана.",
        ),
        L(
          "Move the ring onto what you want and quickly touch your thumb and index finger together and apart. That selects it, just like a mouse click.",
          "Сонгохыг хүссэн зүйл дээрээ цагирагийг аваачаад эрхий, долоовор хуруугаа хурдан нийлүүлж салгавал тухайн зүйл сонгогдоно. Энэ нь хулганы товшилттой адил үйлдэл юм.",
        ),
      ],
    },
    {
      heading: L("How does ATELIER help you?", "ATELIER танд ямар давуу тал өгөх вэ?"),
      body: [
        L("You touch a shared public screen far less.", "Нийтийн дэлгэцэд хүрэх шаардлага эрс багасна."),
        L("You can turn every product in 3D and look at it closely from any side.", "Бүтээгдэхүүн бүрийг 3D-ээр эргүүлж, хүссэн талаас нь ойртуулан харах боломжтой."),
        L("No app to install and no account to create.", "Ямар нэгэн апп суулгах, бүртгэл үүсгэх шаардлагагүй."),
        L("Price, specifications and options are all in one place.", "Үнэ, техникийн үзүүлэлт, хувилбарын мэдээлэл нэг дор харагдана."),
      ],
    },
    {
      heading: L("About prices", "Үнийн мэдээллийн тухай"),
      body: [
        L(
          "Where a product has an official price, it comes from the manufacturer or an authorised retailer and is converted to tögrög at the Mongolbank rate. Import duty, VAT and shipping are not included, so the actual selling price may differ. Products without an official price are marked “Sample price”.",
          "Албан ёсны үнэтэй бүтээгдэхүүний үнийг үйлдвэрлэгч эсвэл албан ёсны борлуулагчийн сайтаас авч, Монголбанкны ханшаар төгрөгт хөрвүүлсэн. Энэ дүнд гаалийн татвар, НӨАТ, тээврийн зардал ороогүй тул бодит худалдах үнэ өөр байж болно. Албан ёсны үнэгүй бүтээгдэхүүнийг “Жишээ үнэ” гэж тэмдэглэсэн.",
        ),
      ],
    },
    {
      heading: L("Health and hygiene", "Эрүүл ахуй"),
      body: [
        L(
          "Touching shared public surfaces less often can support good hygiene habits. ATELIER does not claim to prevent infection.",
          "Нийтийн гадаргуутай хүрэлцэх давтамжийг багасгах нь эрүүл ахуйн зөв дадлыг дэмжинэ. Гэхдээ ATELIER нь халдвараас сэргийлнэ гэж мэдэгддэггүй.",
        ),
      ],
    },
    {
      heading: L("Privacy and security", "Нууцлал ба аюулгүй байдал"),
      body: [
        L(
          "The camera is used only with permission, given by you or when the kiosk is set up. All hand-tracking happens inside this device's browser.",
          "Камерыг зөвхөн таны зөвшөөрлөөр, эсвэл киоскийг тохируулах үед өгсөн зөвшөөрлийн дагуу ашиглана. Гар таних боловсруулалт бүхэлдээ энэ төхөөрөмжийн хөтөч дотор явагдана.",
        ),
        L(
          "We never record, store or upload camera video. Hand points are not saved either, and no facial recognition is used. The camera stops when you leave or the session ends.",
          "Бид камерын бичлэг хийдэггүй, хадгалдаггүй, сервер рүү илгээдэггүй. Гарын цэгийн мэдээллийг мөн хадгалахгүй бөгөөд царай таних технологи огт ашигладаггүй. Таныг киоскоос холдох эсвэл туршлага дуусахад камер автоматаар зогсоно.",
        ),
      ],
    },
  ],
  faq: [
    {
      q: L("How do I use hand gestures?", "Гарын дохиог хэрхэн ашиглах вэ?"),
      a: L(
        "Point with your index finger and the ring on the screen follows it. To select, close your hand into a fist and open it again, like pressing and releasing the left mouse button. If you keep it closed, you “grab” the product and can turn it by moving your hand.",
        "Долоовор хуруугаараа заахад дэлгэц дээрх цагираг хурууг тань дагаж хөдөлнө. Сонгохдоо гараа атгаад буцааж дэлгэнэ. Энэ нь хулганы зүүн товчийг дараад суллахтай адил. Харин атгасан хэвээр барьвал бүтээгдэхүүнийг барьж аваад, гараа хөдөлгөн эргүүлэх боломжтой.",
      ),
    },
    {
      q: L("What if the camera cannot see my hand?", "Камер миний гарыг харахгүй байвал яах вэ?"),
      a: L(
        "Stand 60–120 cm from the screen and keep your hand inside the camera's view, in good light. Strong light or a window behind you makes recognition harder. If your hand leaves the view, any grab stops automatically, so the product never turns by accident.",
        "Дэлгэцээс 60–120 см зайд зогсож, гараа камерын харах хүрээнд, гэрэлтэй газар байлгаарай. Таны ард хүчтэй гэрэл эсвэл цонх байвал гарыг таних хэцүү болдог. Гар камерын хүрээнээс гарахад барьж байсан үйлдэл автоматаар зогсдог тул бүтээгдэхүүн санамсаргүй эргэхгүй.",
      ),
    },
    {
      q: L("How do I turn a product?", "Бүтээгдэхүүнийг яаж эргүүлэх вэ?"),
      a: L(
        "Point at the 3D product, close your hand and hold it for a moment. Then move your hand left, right, up or down and the product follows. Open your hand to let go.",
        "3D бүтээгдэхүүн рүү заагаад гараа атгаж хэсэг хугацаанд барина. Дараа нь гараа зүүн, баруун, дээш, доош хөдөлгөвөл бүтээгдэхүүн дагаж эргэнэ. Гараа дэлгэхэд бүтээгдэхүүн суллагдана.",
      ),
    },
    {
      q: L("How do I zoom in and out?", "Яаж томруулж, жижигрүүлэх вэ?"),
      a: L(
        "Raise the index finger of both hands (or close both hands). Move your hands apart to zoom in and closer together to zoom out. Index and middle finger raised and moved up or down over the product zoom too, like a mouse wheel. You can also use the + and − buttons next to the product.",
        "Хоёр гарын долоовор хуруугаа гаргаад (эсвэл хоёр гараа атгаад) гараа холдуулбал бүтээгдэхүүн томорно, ойртуулбал жижгэрнэ. Бүтээгдэхүүн дээр долоовор, дунд хуруугаа гаргаад дээш, доош хөдөлгөвөл хулганы дугуй шиг томорно. Мөн хажуу дахь +, − товчийг ашиглаж болно.",
      ),
    },
    {
      q: L("How do I move to another product?", "Өөр бүтээгдэхүүн рүү хэрхэн шилжих вэ?"),
      a: L(
        "Swipe your open hand quickly to the left or right to show the next or previous product. You can also point at a product in the list at the bottom and close your hand.",
        "Дэлгэсэн гараа зүүн эсвэл баруун тийш хурдан шудрахад дараагийн буюу өмнөх бүтээгдэхүүн гарч ирнэ. Мөн доод хэсгийн жагсаалтаас хүссэн бүтээгдэхүүн рүүгээ заагаад гараа атгаж сонгож болно.",
      ),
    },
    {
      q: L("Is my cart saved?", "Сагсанд нэмсэн бараа хадгалагдах уу?"),
      a: L(
        "Your cart lasts only for your current visit. If you walk away and nothing happens for a while, it empties automatically for the next visitor.",
        "Сагс зөвхөн таны одоогийн айлчлалын хугацаанд хадгалагдана. Та киоскоос холдож, хэсэг хугацаанд ямар нэгэн үйлдэл хийгдээгүй бол дараагийн хэрэглэгчид зориулж сагс автоматаар хоослогдоно.",
      ),
    },
    {
      q: L("How will payment work?", "Төлбөрөө хэрхэн төлөх вэ?"),
      a: L(
        "Paying by scanning a QPay QR code with your own phone arrives in the next phase. The kiosk never takes your card details, and you enter personal information on your own phone, not on the shared screen. Online payment is not active yet.",
        "Өөрийн утсаар QPay QR код уншуулж төлөх боломж дараагийн шатанд нэмэгдэнэ. Киоск таны банкны картын мэдээллийг хэзээ ч авахгүй бөгөөд хувийн мэдээллээ нийтийн дэлгэцэд бус, өөрийн утсандаа оруулна. Одоогоор онлайн төлбөр идэвхжээгүй байна.",
      ),
    },
    {
      q: L("How do I contact support?", "Дэмжлэгийн багтай хэрхэн холбогдох вэ?"),
      a: L(
        "Ask a store associate for help, or use the form below. Please do not enter sensitive personal details on this shared screen.",
        "Дэлгүүрийн ажилтнаас тусламж хүсэх эсвэл доорх маягтыг ашиглаарай. Нууц, хувийн мэдээллээ энэ нийтийн дэлгэцэд оруулахгүй байхыг зөвлөж байна.",
      ),
    },
  ],
};

export const GESTURES: { id: "point" | "fist" | "grab" | "back" | "scroll" | "zoom" | "swipe"; name: LocalizedText; how: LocalizedText }[] = [
  { id: "point", name: L("Point", "Заах"), how: L("Raise your index finger. The cursor sits on its tip and follows it, like moving a mouse.", "Долоовор хуруугаа гаргахад курсор хурууны үзүүр дээр байж хулгана шиг дагаж хөдөлнө.") },
  { id: "fist", name: L("Click", "Товших"), how: L("Close your hand into a fist, then open it. Works like the left mouse button.", "Гараа атгаад буцааж дэлгэнэ. Хулганы зүүн товч шиг ажиллана.") },
  { id: "grab", name: L("Drag to rotate", "Чирж эргүүлэх"), how: L("Keep your hand closed and move it to rotate a product or look around a space.", "Гараа атгасан чигээр хөдөлгөж бүтээгдэхүүнийг эргүүлнэ, орон зайг эргэн харна.") },
  { id: "back", name: L("Back", "Буцах"), how: L("Touch thumb and middle finger to go back to the previous page.", "Эрхий, дунд хуруугаа нийлүүлбэл өмнөх хуудас руу буцна.") },
  { id: "scroll", name: L("Scroll", "Гүйлгэх"), how: L("Raise your index and middle finger and move your hand up or down, like a mouse wheel. Over a 3D view it zooms or walks.", "Долоовор, дунд хуруугаа гаргаад гараа дээш, доош хөдөлгөнө. Хулганы дугуй шиг ажиллана; 3D дээр томруулж, алхана.") },
  { id: "zoom", name: L("Two-hand zoom", "Хоёр гараар томруулах"), how: L("Point both index fingers; move them apart to zoom in, together to zoom out.", "Хоёр гарын долоовор хуруугаа гаргаад холдуулбал томорно, ойртуулбал жижгэрнэ.") },
  { id: "swipe", name: L("Swipe", "Шудрах"), how: L("Move your hand quickly left or right to browse.", "Гараа зүүн, баруун тийш хурдан хөдөлгөж бүтээгдэхүүн солино.") },
];

export const CONTACT = {
  title: L("Contact support", "Бидэнтэй холбогдох"),
  intro: L(
    "Prefer your phone? Ask a store associate for the support QR code. Please don't enter sensitive personal details on this shared screen.",
    "Утсаараа холбогдохыг хүсвэл дэлгүүрийн ажилтнаас дэмжлэгийн QR кодыг аваарай. Энэ нийтийн дэлгэцэд нууц, хувийн мэдээллээ оруулахгүй байхыг хүсье.",
  ),
  topic: L("Topic", "Сэдэв"),
  topics: [L("Using gestures", "Дохио ашиглах"), L("A product", "Бүтээгдэхүүний талаар"), L("An order", "Захиалгын талаар"), L("Something else", "Бусад асуудал")],
  message: L("Message", "Таны хүсэлт"),
  send: L("Send", "Илгээх"),
  demoNote: L("Demo form: support requests are not sent until the support system is connected.", "Туршилтын маягт: дэмжлэгийн систем холбогдох хүртэл таны хүсэлт хаашаа ч илгээгдэхгүй."),
  thanks: L("Thanks — noted on this device only (demo).", "Баярлалаа. Таны хүсэлт зөвхөн энэ төхөөрөмж дээр тэмдэглэгдлээ (туршилтын горим)."),
};
