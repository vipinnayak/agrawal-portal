import React from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";

import ExecutiveAIChatbot from "./components/ExecutiveAIChatbot";
import Login from "./pages/Login";
import MIS1 from "./pages/MIS1";
import LeaveForm from "./pages/LeaveForm";
import PendingApprovals from "./pages/PendingApprovals";
import AdminMD from "./pages/AdminMD";
import PendingApprovalsAdmin from "./pages/PendingApprovalsAdmin";
import DailyWorking from "./pages/DailyWorking.jsx";
import DailyWorkingForm from "./pages/DailyWorkingForm";
import EmployeeDailyWorking from "./pages/EmployeeDailyWorking";
import NareshPrajapati from "./pages/NareshPrajapati";
import CAHARSHMITTAL from "./pages/CAHARSHMITTAL";
import DailyWorkingNaresh from "./pages/DailyWorkingNaresh";
import DailyAttendance from "./pages/DailyAttendance";
import AttendanceForm from "./pages/AttendanceForm";
import DelegationDashboard from "./pages/DelegationDashboard";
import DelegationForm from "./pages/DelegationForm";
import DailyWorkingHarshMittal from "./pages/DailyWorkingHarshMittal";
import InternalAuditFMS from "./pages/InternalAuditFMS";
import InternalAuditForm from "./pages/InternalAuditForm";
import InternalAuditDetails from "./pages/InternalAuditDetails";
import PmsFMS from "./pages/PmsFMS";
import PmsForm from "./pages/PmsForm";
import PmsDetails from "./pages/PmsDetails";
import CAKANHA from "./pages/CAKANHA";
import DailyWorkingKanha from "./pages/DailyWorkingKanha";
import CAPANKAJ from "./pages/CAPANKAJ";
import DailyWorkingPankaj from "./pages/DailyWorkingPankaj";
import CADRISHTI from "./pages/CADRISHTI";
import DailyWorkingDrishti from "./pages/DailyWorkingDrishti";
import CACHANDAN from "./pages/CACHANDAN";
import DailyWorkingChandan from "./pages/DailyWorkingChandan";
import CAPRATIBHA from "./pages/CAPRATIBHA";
import DailyWorkingPratibha from "./pages/DailyWorkingPratibha";
import CAVIKAS from "./pages/CAVIKAS";
import DailyWorkingVikas from "./pages/DailyWorkingVikas";
import CAVEDANT from "./pages/CAVEDANT";
import DailyWorkingVedant from "./pages/DailyWorkingVedant";
import CAPRIYA from "./pages/CAPRIYA";
import DailyWorkingPriya from "./pages/DailyWorkingPriya";
import CAANKIT from "./pages/CAANKIT";
import DailyWorkingAnkit from "./pages/DailyWorkingAnkit";
import CAMUKUL from "./pages/CAMUKUL";
import DailyWorkingMukul from "./pages/DailyWorkingMukul";
import CARUPESH from "./pages/CARUPESH";
import DailyWorkingRupesh from "./pages/DailyWorkingRupesh";
import Rajni from "./pages/Rajni";
import YashJairaj from "./pages/YashJairaj";
import Yogita from "./pages/Yogita";
import Supriya from "./pages/Supriya";
import Bhavika from "./pages/Bhavika";
import Babitahr from "./pages/Babitahr";
import Sarikahr from "./pages/Sarikahr";
import Meenu from "./pages/Meenu";
import Amit from "./pages/Amit";
import Vaishali from "./pages/Vaishali";
import Vicky from "./pages/Vicky";
import Vimal from "./pages/Vimal";
import Chandrabhusan from "./pages/Chandrabhusan";
import Tushar from "./pages/Tushar";
import Reports from "./pages/Reports";
import TRDewangan from "./pages/TRDewangan";
import KhemlalSahu from "./pages/KhemlalSahu";
import RohitVibhar from "./pages/RohitVibhar";
import ShubhamChoudhary from "./pages/ShubhamChoudhary";
import KundanYadav from "./pages/KundanYadav";
import AkashYadav from "./pages/AkashYadav";
import VikasSingh from "./pages/VikasSingh";
import GauriSharma from "./pages/GauriSharma";
import DayaluDewangan from "./pages/DayaluDewangan";
import JituTati from "./pages/JituTati";
import LakhanLal from "./pages/LakhanLal";
import DaLakhanLal from "./pages/DaLakhanLal";
import RahulSinghBanjara from "./pages/RahulSinghBanjara";
import DaRahulSinghBanjara from "./pages/DaRahulSinghBanjara";
import KrishnakantShriwas from "./pages/KrishnakantShriwas";
import DaKrishnakant from "./pages/DaKrishnakant";
import MohitAgrawal from "./pages/MohitAgrawal";
import DaMohitAgrawal from "./pages/DaMohitAgrawal";
import MokshJain from "./pages/MokshJain";
import DaMokshJain from "./pages/DaMokshJain";
import NikitaSahu from "./pages/NikitaSahu";
import DaNikitaSahu from "./pages/DaNikitaSahu";
import AbhishekSoni from "./pages/AbhishekSoni";
import DaAbhishekSoni from "./pages/DaAbhishekSoni";
import PunitChopra from "./pages/PunitChopra";
import DaPunitChopra from "./pages/DaPunitChopra";
import AashaySinha from "./pages/AashaySinha";
import DaAashaySinha from "./pages/DaAashaySinha";
import VanshAgrawal from "./pages/VanshAgrawal";
import DaVanshAgrawal from "./pages/DaVanshAgrawal";
import TVijayShankar from "./pages/TVijayShankar";
import DaTVijayShankar from "./pages/DaTVijayShankar";
import DailyAttendanceHarshMittal from "./pages/DailyAttedanceHarshMittal";
import DailyAttendanceChandan from "./pages/DailyAttedanceChandan";
import DailyAttendanceDrishti from "./pages/DailyAttedanceDrishti";
import DailyAttendanceKanha from "./pages/DailyAttedanceKanha";
import DailyAttendancePankaj from "./pages/DailyAttedancePankaj";
import DailyAttendancePratibha from "./pages/DailyAttedancePratibha";
import DailyAttendancePriyaDhani from "./pages/DailyAttedancePriyaDhani";
import DailyAttendanceVedant from "./pages/DailyAttedanceVedant";
// import DailyAttendanceVipin from "./pages/DailyAttedanceVipin";
import DailyAttendanceVikas from "./pages/DailyAttedanceVikas";
import DailyAttendanceYash from "./pages/DailyAttedanceYash";
import DailyAttendanceAkshita from "./pages/DailyAttendanceAkshita";
import DailyAttendanceRadhikaSingh from "./pages/DailyAttendanceRadhikaSingh";
import DaKhushali from "./pages/DaKhushali";
import AryamanDhar from "./pages/AryamanDhar";
import VikasSonwani from "./pages/VikasSonwani";
import PiyushVerma from "./pages/PiyushVerma";
import AnkitSingh from "./pages/AnkitSingh";
import PoorvaSharma from "./pages/PoorvaSharma";
import SimranPatnaik from "./pages/SimranPatnaik";
import AdityaRaj from "./pages/AdityaRaj";
import ChetnaAgrawal from "./pages/ChetnaAgrawal";
import SaniaDalwani from "./pages/SaniaDalwani";
import AnirudhAgrawal from "./pages/AnirudhAgrawal";
import PalakDodani from "./pages/PalakDodani";
import HarshGupta from "./pages/HarshGupta";
import NikhilDawani from "./pages/NikhilDawani";
import AkshitaAgrawal from "./pages/AkshitaAgrawal";
import SarthakJain from "./pages/SarthakJain";
import MahakJain from "./pages/MahakJain";
import PihuAgrawal from "./pages/PihuAgrawal";
import SonalMeghani from "./pages/SonalMeghani";
import DeevyaVerma from "./pages/DeevyaVerma";
import YogeshSonkar from "./pages/YogeshSonkar";
import MuktiPathak from "./pages/MuktiPathak";
import ShushantTiwari from "./pages/ShushantTiwari";
import ShubhamVerma from "./pages/ShubhamVerma";
import SanidhyaNahar from "./pages/SanidhyaNahar";
import MDSIR from "./pages/MDSIR";
import AttendanceReport from "./pages/AttendanceReport";
import AddClient from "./pages/AddClient";
import ClientMaster from "./pages/ClientMaster";
import DAKUNDAN from "./pages/DAKUNDAN";
import DASONAL from "./pages/DASONAL";
import DailyAttendanceMDSIR from "./pages/DailyAttedanceMDSIR";
import DaAryaman from "./pages/DaAryaman";
import DaAnkitSingh from "./pages/DaAnkitSingh";
import DaAkshita from "./pages/DaAkshita";
import DaAdityaRaj from "./pages/DaAdityaRaj";
import DaAnirudh from "./pages/DaAnirudh";
import DaAkashYadav from "./pages/DaAkashYadav";
import Dababita from "./pages/Dababita";
import DaBhavika from "./pages/DaBhavika";
import DaChetna from "./pages/DaChetna";
import AmitChandrakar from "./pages/AmitChandrakar";
import EmployeeCard from "./pages/EmployeeCard";
import EmployeeMaster from "./pages/EmployeeMaster";
import AddEmployeeForm from "./pages/AddEmployeeForm";
import ExitEmployeeForm from "./pages/ExitEmployeeForm";
import MIS2Delegation from "./pages/MIS2Delegation";
import CDHarshMittal from "./pages/Checklist&Delegation/CDHarshMittal";
import CDChandanSingh from "./pages/Checklist&Delegation/CDChandhanSingh";
import CDDrishtiChandnani from "./pages/Checklist&Delegation/CDDrishtiChandnani";
import CDPankajAgrawal from "./pages/Checklist&Delegation/CDPankajAgrawal";
import CDPratibhaAgrawal from "./pages/Checklist&Delegation/CDPratibhaAgrawal";
import CDPriyaDhani from "./pages/Checklist&Delegation/CDPriyaDhani";
import CDVedant from "./pages/Checklist&Delegation/CDVedant";
import CDVikasGoyal from "./pages/Checklist&Delegation/CDVikasGoyal";
import  ClientMasterFMS  from "./pages/ClientMasterFMS";
import ClientAction from "./pages/ClientAction";
import DaDeevya from "./pages/Juniorsandplant/DaDeevya";
import DaDevdipil from "./pages/Juniorsandplant/DaDevdipil";
import DaDipti from "./pages/Juniorsandplant/DaDipti";
import DaGauri from "./pages/Juniorsandplant/DaGauri";
import DaHarshKumarGupta from "./pages/Juniorsandplant/DaHarshKumarGupta";
import Dakundan from "./pages/Juniorsandplant/Dakundan";
import DaDayalu from "./pages/Juniorsandplant/DaDayalu";
import DaJituTati from "./pages/Juniorsandplant/DaJituTati";
import DaKhemlalSahu from "./pages/Juniorsandplant/DaKhemlalSahu";
import DaMahakJain from "./pages/Juniorsandplant/DaMahakJain";
import DaMeenuPatel from "./pages/Juniorsandplant/DaMeenuPatel";
import DaMuktiPathak from "./pages/Juniorsandplant/DaMuktiPathak";
import DaNareshPrajapati from "./pages/Juniorsandplant/DaNareshPrajapati";
import DaNikhilDawani from "./pages/Juniorsandplant/DaNikhilDawani";
import Akshita from "./pages/Akshita";
import ManviRoy from "./pages/ManviRoy";
import RadhikaSinghBhaitan from "./pages/RadhikaSinghBhaitan";
import DailyAttendanceManviRoy from "./pages/DailyAttendanceManviRoy";
import KhushaliSahuHr from "./pages/KhushaliSahuHr";
import Forms from "./pages/Forms";
import { ARTICLES_LIST, normalizeName } from "./utils/attendanceConfig";

// Allowed executive dashboards where the Executive AI Chatbot is visible:
// Full Executive Access (All modules: Attendance, Daily Working, PMS, Task Delegation, FMS, Labour Law, 360):
// 1. Admin Dashboard (/admin-md, /admin, /rajesh-agrawal, /pending-approvals-admin)
// 2. Supriya Dashboard (/supriya)
// 3. Vaishali Dashboard (/vaishali)
// 4. Rajni Dashboard (/rajni)
const FULL_EXECUTIVE_CHATBOT_PATHS = [
  "/admin-md",
  "/admin",
  "/pending-approvals-admin",
  "/rajesh-agrawal",
  "/supriya",
  "/vaishali",
  "/rajni",
];

// Attendance-Only Executive Chatbot Access:
// 5. Babita Dashboard (/babita, /dababita)
// 6. Khushali Dashboard (/khushali-sahu, /khushali, /dakhushali)
// 7. Yogita Dashboard (/yogita)
// 8. Bhavika Dashboard (/bhavika, /dabhavika)
const ATTENDANCE_ONLY_CHATBOT_PATHS = [
  "/babita",
  "/dababita",
  "/khushali-sahu",
  "/khushali",
  "/dakhushali",
  "/yogita",
  "/bhavika",
  "/dabhavika",
];

// Daily Working-Only Executive Chatbot Access for all 28 Articles:
const ARTICLE_DAILY_WORKING_ONLY_CHATBOT_PATHS = [
  "/adityaraj",
  "/daaditya",
  "/akshita",
  "/akshitaa",
  "/daakshita",
  "/anirudh",
  "/daanirudh",
  "/ankit-singh",
  "/daankitsingh",
  "/ca-ankit",
  "/daily-working-ankit",
  "/aryaman",
  "/daaryaman",
  "/deevya",
  "/dadeevya",
  "/harsh-gupta",
  "/daharshkumargupta",
  "/mahak",
  "/damahakjain",
  "/mahak-khatri",
  "/manvi-roy",
  "/damanviroy",
  "/moksh",
  "/mukti",
  "/damuktipathak",
  "/naresh-prajapati",
  "/danaresh",
  "/daily-working-naresh",
  "/nikhil",
  "/danikhildawani",
  "/palak",
  "/pihu",
  "/piyush",
  "/poorva-sharma",
  "/radhika-singh",
  "/daradhika",
  "/sania",
  "/sanidhya",
  "/sarthak",
  "/shubham",
  "/shubham-verma",
  "/simran-patnaik",
  "/sonal",
  "/dasonal",
  "/shushant",
  "/sushant",
  "/vikas-sonwani",
  "/yogesh",
  "/lakhan-lal",
  "/lakhanlal",
  "/lakhan",
  "/dalakhanlal",
  "/dalakhan",
  "/rahul-singh-banjara",
  "/rahulsinghbanjara",
  "/rahul-singh",
  "/rahulsingh",
  "/darahulsinghbanjara",
  "/darahulsingh",
  "/da-rahul-singh-banjara",
  "/krishnakant-shriwas",
  "/krishnakantshriwas",
  "/krishnakant",
  "/dakrishnakant",
  "/da-krishnakant",
  "/mohit-agrawal",
  "/mohitagrawal",
  "/mohit",
  "/damohitagrawal",
  "/damohit",
  "/da-mohit-agrawal",
  "/moksh-jain",
  "/mokshjain",
  "/damokshjain",
  "/damoksh",
  "/da-moksh-jain",
  "/nikita-sahu",
  "/nikitasahu",
  "/nikita",
  "/danikitasahu",
  "/danikita",
  "/da-nikita-sahu",
  "/abhishek-soni",
  "/abhisheksoni",
  "/abhishek",
  "/daabhisheksoni",
  "/daabhishek",
  "/da-abhishek-soni",
  "/punit-chopra",
  "/punitchopra",
  "/punit",
  "/dapunitchopra",
  "/dapunit",
  "/da-punit-chopra",
  "/aashay-sinha",
  "/aashaysinha",
  "/aashay",
  "/daaashaysinha",
  "/daaashay",
  "/da-aashay-sinha",
  "/tvijay-shankar",
  "/tvijayshankar",
  "/vijay-shankar",
  "/vijayshankar",
  "/t-vijay-shankar",
  "/datvijayshankar",
  "/davijayshankar",
  "/da-tvijay-shankar",
  "/mis2delegation",
];

function GlobalExecutiveChatbot() {
  const location = useLocation();
  const currentPath = (location.pathname || "").toLowerCase().trim().replace(/\/+$/, "");

  // Full Executive Access for Admin, Supriya, Vaishali, and Rajni
  const isFullExecutive = FULL_EXECUTIVE_CHATBOT_PATHS.some(
    (allowedPath) => currentPath === allowedPath || currentPath.startsWith(`${allowedPath}/`)
  );

  // Attendance-Only Access for Babita, Khushali, Yogita, and Bhavika
  const isAttendanceOnly = ATTENDANCE_ONLY_CHATBOT_PATHS.some(
    (allowedPath) => currentPath === allowedPath || currentPath.startsWith(`${allowedPath}/`)
  );

  // Daily Working-Only Access for all 28 Articles
  const isArticle =
    ARTICLE_DAILY_WORKING_ONLY_CHATBOT_PATHS.some(
      (allowedPath) => currentPath === allowedPath || currentPath.startsWith(`${allowedPath}/`)
    ) ||
    (currentPath.startsWith("/employee-daily-working/") &&
      ARTICLES_LIST.some((art) => {
        const cleanArt = normalizeName(art.name);
        const urlName = decodeURIComponent(currentPath.replace("/employee-daily-working/", "")).toLowerCase();
        return cleanArt === normalizeName(urlName);
      }));

  const isDailyWorkingOnly = !isFullExecutive && !isAttendanceOnly && isArticle;

  if (!isFullExecutive && !isAttendanceOnly && !isDailyWorkingOnly) {
    return null;
  }
  return (
    <ExecutiveAIChatbot
      attendanceOnly={isAttendanceOnly}
      dailyWorkingOnly={isDailyWorkingOnly}
    />
  );
}

function App() {

  return (

    <BrowserRouter>

      <Routes>

        {/* LOGIN */}

        <Route
          path="/"
          element={<Login />}
        />
        <Route
          path="/forms"
          element={<Forms />}
        />
        <Route
          path="/amit-chandrakar"
          element={<AmitChandrakar/>}
        />
        <Route
          path="/client-action"
          element={<ClientAction/>}
        />
        <Route
          path="/dadeevya"
          element={<DaDeevya/>}
        />
        <Route
          path="/dakhemlalsahu"
          element={<DaKhemlalSahu/>}
        />
        <Route
          path="/damahakjain"
          element={<DaMahakJain/>}
        />
        <Route
          path="/dameenupatel"
          element={<DaMeenuPatel/>}
        />
        <Route
          path="/damuktipathak"
          element={<DaMuktiPathak/>}
        />
        <Route
          path="/danaresh"
          element={<DaNareshPrajapati/>}
        />
        <Route
          path="/danikhildawani"
          element={<DaNikhilDawani/>}
        />
        <Route
          path="/dajitutati"
          element={<DaJituTati/>}
        />
        <Route
          path="/client-master-fms"
          element={<ClientMasterFMS/>}
        />
        <Route
          path="/dadayalu"
          element={<DaDayalu/>}
        />
        <Route
          path="/dadevdipil"
          element={<DaDevdipil/>}
        />
        <Route
          path="/dadipti"
          element={<DaDipti/>}
        />
        <Route
          path="/dagauri"
          element={<DaGauri/>}
        />
        <Route
          path="/daharshkumargupta"
          element={<DaHarshKumarGupta/>}
        />
        <Route
          path="/dakundan"
          element={<Dakundan/>}
        />
        <Route
          path="/dachandan"
          element={<DailyAttendanceChandan/>}
        />
         <Route
          path="/dadrishti"
          element={<DailyAttendanceDrishti/>}
        />
         {/* <Route
          path="/davipin"
          element={<DailyAttendanceVipin/>}
        /> */}
         <Route
          path="/daharshmittal"
          element={<DailyAttendanceHarshMittal/>}
        />
         <Route
          path="/dakanha"
          element={<DailyAttendanceKanha/>}
        />
         <Route
          path="/damdsir"
          element={<DailyAttendanceMDSIR/>}
        />
         <Route
          path="/dapankaj"
          element={<DailyAttendancePankaj/>}
        />
         <Route
          path="/dapratibha"
          element={<DailyAttendancePratibha/>}
        />
         <Route
          path="/dapriyadhani"
          element={<DailyAttendancePriyaDhani/>}
        />
         <Route
          path="/davedant"
          element={<DailyAttendanceVedant/>}
        />
         <Route
          path="/davikas"
          element={<DailyAttendanceVikas/>}
        />
         <Route
          path="/daakshita"
          element={<DailyAttendanceAkshita/>}
        />
         <Route
          path="/daradhika"
          element={<DailyAttendanceRadhikaSingh/>}
        />
         <Route
          path="/dakhushali"
          element={<DaKhushali/>}
        />

          <Route
    path="/exitemployee/:id"
    element={<ExitEmployeeForm />}
  />
  <Route
          path="/cdharshmittal"
          element={<CDHarshMittal/>}
        />
         <Route
          path="/cdchandansingh"
          element={<CDChandanSingh/>}
        />
         <Route
          path="/cddrishtichandnani"
          element={<CDDrishtiChandnani/>}
        />
         <Route
          path="/cdpankajagrawal"
          element={<CDPankajAgrawal/>}
        />
         <Route
          path="/cdharshmittal"
          element={<CDHarshMittal/>}
        />
         <Route
          path="/cdpratibhaagrawal"
          element={<CDPratibhaAgrawal/>}
        />
         <Route
          path="/cdpriyadhani"
          element={<CDPriyaDhani/>}
        />
         <Route
          path="/cdvedant"
          element={<CDVedant/>}
        />
         <Route
          path="/cdvikasgoyal"
          element={<CDVikasGoyal/>}
        />


         <Route
          path="/employee-card"
          element={<EmployeeCard/>}
        />

         <Route
          path="/mis2delegation"
          element={<MIS2Delegation/>}
        />
        <Route path="/addemployeeform" element={<AddEmployeeForm />} />
        <Route
          path="/dakundan"
          element={<DAKUNDAN/>}
        />
        <Route
          path="/employeemaster"
          element={<EmployeeMaster />}
        />
        <Route
          path="/daaditya"
          element={<DaAdityaRaj/>}
        />
        <Route
          path="/dachetna"
          element={<DaChetna/>}
        />
        <Route
          path="/daakash"
          element={<DaAkashYadav/>}
        />
         <Route
          path="/dabhavika"
          element={<DaBhavika/>}
        />
        <Route
          path="/daakshita"
          element={<DaAkshita/>}
        />
        <Route
          path="/daankitsingh"
          element={<DaAnkitSingh/>}
        />
        <Route
          path="/daanirudh"
          element={<DaAnirudh/>}
        />
        <Route
          path="/daaryaman"
          element={<DaAryaman/>}
        />
        <Route
          path="/dasonal"
          element={<DASONAL/>}
        />
        <Route
          path="/dababita"
          element={<Dababita/>}
        />
        <Route
          path="/daharshmittal"
          element={<DailyAttendanceHarshMittal/>}
        />
        <Route
          path="/dailyMDSIR"
          element={<DailyAttendanceMDSIR/>}
        />
        <Route
          path="/rajesh-agrawal"
          element={<MDSIR/>}
        />
        <Route
          path="/attendance-report"
          element={<AttendanceReport/>}
        />
        <Route path="/client-master" element={<ClientMaster/>}/>
        <Route path="/add-client" element={<AddClient/>}/>
        <Route
          path="/aryaman"
          element={<AryamanDhar/>}
        />
        <Route
          path="/vikas-sonwani"
          element={<VikasSonwani/>}
        />
        <Route
          path="/piyush"
          element={<PiyushVerma/>}
        />
        <Route
          path="/ankit-singh"
          element={<AnkitSingh/>}
        />
        <Route
          path="/poorva-sharma"
          element={<PoorvaSharma/>}
        />
        <Route
          path="/simran-patnaik"
          element={<SimranPatnaik/>}
        />
        <Route
          path="/shubham-verma"
          element={<ShubhamVerma/>}
        />
        <Route
          path="/sanidhya"
          element={<SanidhyaNahar/>}
        />
        <Route
          path="/adityaraj"
          element={<AdityaRaj/>}
        />
        <Route
          path="/chetna"
          element={<ChetnaAgrawal/>}
        />
        <Route
          path="/sania"
          element={<SaniaDalwani/>}
        />
        <Route
          path="/anirudh"
          element={<AnirudhAgrawal/>}
        />
        <Route
          path="/palak"
          element={<PalakDodani/>}
        />
        <Route
          path="/harsh-gupta"
          element={<HarshGupta/>}
        />
        <Route
          path="/nikhil"
          element={<NikhilDawani/>}
        />
        <Route
          path="/akshitaA"
          element={<AkshitaAgrawal/>}
        />
        <Route
          path="/sarthak"
          element={<SarthakJain/>}
        />
        <Route
          path="/mahak"
          element={<MahakJain/>}
        />
        <Route
          path="/pihu"
          element={<PihuAgrawal/>}
        />
        <Route
          path="/sonal"
          element={<SonalMeghani/>}
        />
        <Route
          path="/deevya"
          element={<DeevyaVerma/>}
        />
        <Route
          path="/yogesh"
          element={<YogeshSonkar/>}
        />
        <Route
          path="/mukti"
          element={<MuktiPathak/>}
        />
        <Route
          path="/shushant"
          element={<ShushantTiwari/>}
        />
        <Route
          path="/radhika-singh"
          element={<RadhikaSinghBhaitan/>}
        />
        <Route
          path="/dapankaj"
          element={<DailyAttendancePankaj/>}
        />
        <Route
          path="/dapratibha"
          element={<DailyAttendancePratibha/>}
        />
        <Route
          path="/dadrishti"
          element={<DailyAttendanceDrishti/>}
        />
        <Route
          path="/davikas"
          element={<DailyAttendanceVikas/>}
        />
        <Route
          path="/dachandan"
          element={<DailyAttendanceChandan/>}
        />
        <Route
          path="/dakanha"
          element={<DailyAttendanceKanha/>}
        />
        <Route
          path="/davedant"
          element={<DailyAttendanceVedant/>}
        />
        <Route
          path="/dapriya"
          element={<DailyAttendancePriyaDhani/>}
        />
        <Route
          path="/dayash"
          element={<DailyAttendanceYash/>}
        />
        {/* <Route
          path="/davipin"
          element={<DailyAttendanceVipin/>}
        /> */}
        <Route
          path="/damanviroy"
          element={<DailyAttendanceManviRoy/>}
        />
        <Route
          path="/trdewangan"
          element={<TRDewangan/>}
        />
        <Route
          path="/khemlalsahu"
          element={<KhemlalSahu/>}
        />
        <Route
          path="/rohitvibhar"
          element={<RohitVibhar/>}
        />
        <Route
          path="/shubham"
          element={<ShubhamChoudhary/>}
        />
        <Route
          path="/kundan"
          element={<KundanYadav/>}
        />
        <Route
          path="/akash"
          element={<AkashYadav/>}
        />
        <Route
          path="/vikas"
          element={<VikasSingh/>}
        />
        <Route
          path="/gauri"
          element={<GauriSharma/>}
        />
        <Route
          path="/dayalu"
          element={<DayaluDewangan/>}
        />
        <Route
          path="/jeetu"
          element={<JituTati/>}
        />
        <Route
          path="/lakhan-lal"
          element={<LakhanLal/>}
        />
        <Route
          path="/lakhanlal"
          element={<LakhanLal/>}
        />
        <Route
          path="/lakhan"
          element={<LakhanLal/>}
        />
        <Route
          path="/dalakhanlal"
          element={<DaLakhanLal/>}
        />
        <Route
          path="/dalakhan"
          element={<DaLakhanLal/>}
        />
        <Route
          path="/rahul-singh-banjara"
          element={<RahulSinghBanjara/>}
        />
        <Route
          path="/rahulsinghbanjara"
          element={<RahulSinghBanjara/>}
        />
        <Route
          path="/rahul-singh"
          element={<RahulSinghBanjara/>}
        />
        <Route
          path="/rahulsingh"
          element={<RahulSinghBanjara/>}
        />
        <Route
          path="/darahulsinghbanjara"
          element={<DaRahulSinghBanjara/>}
        />
        <Route
          path="/darahulsingh"
          element={<DaRahulSinghBanjara/>}
        />
        <Route
          path="/da-rahul-singh-banjara"
          element={<DaRahulSinghBanjara/>}
        />
        <Route
          path="/krishnakant-shriwas"
          element={<KrishnakantShriwas/>}
        />
        <Route
          path="/krishnakantshriwas"
          element={<KrishnakantShriwas/>}
        />
        <Route
          path="/krishnakant"
          element={<KrishnakantShriwas/>}
        />
        <Route
          path="/dakrishnakant"
          element={<DaKrishnakant/>}
        />
        <Route
          path="/da-krishnakant"
          element={<DaKrishnakant/>}
        />
        <Route
          path="/mohit-agrawal"
          element={<MohitAgrawal/>}
        />
        <Route
          path="/mohitagrawal"
          element={<MohitAgrawal/>}
        />
        <Route
          path="/mohit"
          element={<MohitAgrawal/>}
        />
        <Route
          path="/damohitagrawal"
          element={<DaMohitAgrawal/>}
        />
        <Route
          path="/damohit"
          element={<DaMohitAgrawal/>}
        />
        <Route
          path="/da-mohit-agrawal"
          element={<DaMohitAgrawal/>}
        />
        <Route
          path="/moksh-jain"
          element={<MokshJain/>}
        />
        <Route
          path="/mokshjain"
          element={<MokshJain/>}
        />
        <Route
          path="/moksh"
          element={<MokshJain/>}
        />
        <Route
          path="/damokshjain"
          element={<DaMokshJain/>}
        />
        <Route
          path="/damoksh"
          element={<DaMokshJain/>}
        />
        <Route
          path="/da-moksh-jain"
          element={<DaMokshJain/>}
        />
        <Route
          path="/nikita-sahu"
          element={<NikitaSahu/>}
        />
        <Route
          path="/nikitasahu"
          element={<NikitaSahu/>}
        />
        <Route
          path="/nikita"
          element={<NikitaSahu/>}
        />
        <Route
          path="/danikitasahu"
          element={<DaNikitaSahu/>}
        />
        <Route
          path="/danikita"
          element={<DaNikitaSahu/>}
        />
        <Route
          path="/da-nikita-sahu"
          element={<DaNikitaSahu/>}
        />
        <Route
          path="/abhishek-soni"
          element={<AbhishekSoni/>}
        />
        <Route
          path="/abhisheksoni"
          element={<AbhishekSoni/>}
        />
        <Route
          path="/abhishek"
          element={<AbhishekSoni/>}
        />
        <Route
          path="/daabhisheksoni"
          element={<DaAbhishekSoni/>}
        />
        <Route
          path="/daabhishek"
          element={<DaAbhishekSoni/>}
        />
        <Route
          path="/da-abhishek-soni"
          element={<DaAbhishekSoni/>}
        />
        <Route
          path="/punit-chopra"
          element={<PunitChopra/>}
        />
        <Route
          path="/punitchopra"
          element={<PunitChopra/>}
        />
        <Route
          path="/punit"
          element={<PunitChopra/>}
        />
        <Route
          path="/dapunitchopra"
          element={<DaPunitChopra/>}
        />
        <Route
          path="/dapunit"
          element={<DaPunitChopra/>}
        />
        <Route
          path="/da-punit-chopra"
          element={<DaPunitChopra/>}
        />
        <Route
          path="/aashay-sinha"
          element={<AashaySinha/>}
        />
        <Route
          path="/aashaysinha"
          element={<AashaySinha/>}
        />
        <Route
          path="/aashay"
          element={<AashaySinha/>}
        />
        <Route
          path="/daaashaysinha"
          element={<DaAashaySinha/>}
        />
        <Route
          path="/daaashay"
          element={<DaAashaySinha/>}
        />
        <Route
          path="/da-aashay-sinha"
          element={<DaAashaySinha/>}
        />
        <Route
          path="/tvijay-shankar"
          element={<TVijayShankar/>}
        />
        <Route
          path="/tvijayshankar"
          element={<TVijayShankar/>}
        />
        <Route
          path="/t-vijay-shankar"
          element={<TVijayShankar/>}
        />
        <Route
          path="/vijay-shankar"
          element={<TVijayShankar/>}
        />
        <Route
          path="/vijayshankar"
          element={<TVijayShankar/>}
        />
        <Route
          path="/datvijayshankar"
          element={<DaTVijayShankar/>}
        />
        <Route
          path="/davijayshankar"
          element={<DaTVijayShankar/>}
        />
        <Route
          path="/da-tvijay-shankar"
          element={<DaTVijayShankar/>}
        />

        {/* MIS 1 */}
        <Route
          path="/yash"
          element={<YashJairaj />}
        />
         <Route
          path="/reports"
          element={<Reports/>}
        />
         <Route
          path="/amit"
          element={<Amit/>}
        />
         <Route
          path="/vaishali"
          element={<Vaishali/>}
        />
         <Route
          path="/vicky"
          element={<Vicky/>}
        />
         <Route
          path="/vimal"
          element={<Vimal/>}
        />
         <Route
          path="/chandrabhusan"
          element={<Chandrabhusan/>}
        />
         <Route
          path="/tushar"
          element={<Tushar/>}
        />
        <Route
          path="/meenu"
          element={<Meenu />}
        />
        <Route
          path="/vansh-agrawal"
          element={<VanshAgrawal />}
        />
        <Route
          path="/vanshagrawal"
          element={<VanshAgrawal />}
        />
        <Route
          path="/vansh"
          element={<VanshAgrawal />}
        />
        <Route
          path="/davanshagrawal"
          element={<DaVanshAgrawal />}
        />
        <Route
          path="/davansh"
          element={<DaVanshAgrawal />}
        />
        <Route
          path="/da-vansh-agrawal"
          element={<DaVanshAgrawal />}
        />
        <Route
          path="/yogita"
          element={<Yogita />}
        />
        <Route
          path="/bhavika"
          element={<Bhavika />}
        />
        <Route
          path="/babita"
          element={<Babitahr />}
        />
        <Route
          path="/sarika"
          element={<Sarikahr />}
        />
        <Route
          path="/supriya"
          element={<Supriya />}
        />
        <Route
          path="/rajni"
          element={<Rajni />}
        />
         <Route
          path="/akshita"
          element={<Akshita/>}
        />
         <Route
          path="/manvi-roy"
          element={<ManviRoy/>}
        />
        <Route
          path="/mis1"
          element={<MIS1 />}
        />

        <Route
          path="/khushali-sahu"
          element={<KhushaliSahuHr />} 
        />
       

        {/* ADMIN MD */}

        <Route
          path="/admin-md"
          element={<AdminMD />}
        />
        <Route
          path="/admin"
          element={<AdminMD />}
        />

        {/* LEAVE FORM */}

        <Route
          path="/leave-form"
          element={<LeaveForm />}
        />

        {/* MIS 1 PENDING APPROVALS */}

        <Route
          path="/pending-approvals"
          element={<PendingApprovals />}
        />

        {/* ADMIN PENDING APPROVALS */}

        <Route
          path="/pending-approvals-admin"
          element={<PendingApprovalsAdmin />}
        />

        {/* DAILY WORKING */}

        <Route
          path="/daily-working"
          element={<DailyWorking />}
        />

        <Route
          path="/employee-daily-working/:empName"
          element={<EmployeeDailyWorking />}
        />

        <Route
          path="/employee-daily-working"
          element={<EmployeeDailyWorking />}
        />

        {/* DAILY WORKING FORM */}

        <Route
          path="/daily-working-form"
          element={<DailyWorkingForm />}
        />

        {/* NARESH PRAJAPATI */}

        <Route
          path="/naresh-prajapati"
          element={<NareshPrajapati />}
        />
        <Route
          path="/ca-harsh-mittal"
          element={<CAHARSHMITTAL />}
        />
        <Route
          path="/ca-priya"
          element={<CAPRIYA />}
        />
        <Route
          path="/ca-vedant"
          element={<CAVEDANT />}
        />
        <Route
          path="/ca-ankit"
          element={<CAANKIT />}
        />
        <Route
          path="/ca-rupesh"
          element={<CARUPESH />}
        />
        <Route
          path="/ca-mukul"
          element={<CAMUKUL />}
        />
         <Route
          path="/ca-kanha"
          element={<CAKANHA />}
        />
        <Route
          path="/ca-pankaj"
          element={<CAPANKAJ />}
        />
        <Route
          path="/ca-vikas"
          element={<CAVIKAS />}
        />
        <Route
          path="/ca-pratibha"
          element={<CAPRATIBHA />}
        />
        <Route
          path="/ca-chandan"
          element={<CACHANDAN />}
        />
         <Route
          path="/ca-drishti"
          element={<CADRISHTI />}
        />
      
  <Route
          path="/DelegationDashboard"
          element={<DelegationDashboard />}
        />
        {/* DAILY WORKING NARESH */}

        {/* <Route
          path="/daily-working-vipin"
          element={<DailyWorkingVipin />}
        /> */}
        <Route
          path="/daily-working-naresh"
          element={<DailyWorkingNaresh />}
        />
        <Route
          path="/daily-working-pratibha"
          element={<DailyWorkingPratibha />}
        />
         <Route
          path="/daily-working-harsh-mittal"
          element={<DailyWorkingHarshMittal />}
        />
        <Route
          path="/daily-working-ankit"
          element={<DailyWorkingAnkit />}
        />
        <Route
          path="/daily-working-rupesh"
          element={<DailyWorkingRupesh />}
        />
         <Route
          path="/daily-working-mukul"
          element={<DailyWorkingMukul />}
        />
        <Route
          path="/daily-working-vedant"
          element={<DailyWorkingVedant />}
        />
        <Route
          path="/daily-working-priya"
          element={<DailyWorkingPriya />}
        />
        <Route
          path="/daily-working-Vikas"
          element={<DailyWorkingVikas />}
        />
        <Route
          path="/daily-working-Kanha"
          element={<DailyWorkingKanha />}
        />
         <Route
          path="/daily-working-chandan"
          element={<DailyWorkingChandan />}
        />
        <Route
          path="/daily-working-Drishti"
          element={<DailyWorkingDrishti />}
        />
        <Route
          path="/daily-working-pankaj"
          element={<DailyWorkingPankaj />}
        />
        <Route
  path="/internalauditform"
  element={<InternalAuditForm />}
/>
  <Route
 path="/internalauditdetails"
 element={<InternalAuditDetails/>}
/>
 <Route
  path="/internal-audit-fms"
  element={<InternalAuditFMS />}
/>
<Route
  path="/pmsform"
  element={<PmsForm />}
/>
<Route
  path="/pmsdetails"
  element={<PmsDetails />}
/>
<Route
  path="/pms-fms"
  element={<PmsFMS />}
/>
<Route
  path="/pms"
  element={<PmsFMS />}
/>

<Route
  path="/daily-attendance"
  element={<DailyAttendance />}
/>
<Route
  path="/attendance-form"
  element={<AttendanceForm />}
/>
<Route
  path="/delegation-form"
  element={<DelegationForm />}
/>
      </Routes>

      {/* Unified Executive AI Chatbot available on all employee dashboards after login (hidden on login page) */}
      <GlobalExecutiveChatbot />

    </BrowserRouter>

  );

}

export default App;