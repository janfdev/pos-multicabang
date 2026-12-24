/**
 * Lapisan ikon tunggal aplikasi.
 *
 * Semua ikon berasal dari Iconoir (iconoir-react). Komponen lain TIDAK
 * mengimpor library ikon langsung; mereka mengimpor dari modul ini dengan
 * nama semantik yang stabil. Mengganti library ikon cukup mengubah file ini.
 *
 * Adapter `withIconProps` menerima prop `size`/`strokeWidth` gaya Lucide
 * dan menerjemahkannya ke width/height/strokeWidth SVG Iconoir, sehingga
 * pemakaian lama tidak perlu diubah satu per satu.
 */
import { createElement, type ComponentType, type SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement> & {
  size?: number | string;
  strokeWidth?: number | string;
};

function withIconProps(Icon: ComponentType<SVGProps<SVGSVGElement>>) {
  return function AppIcon({ size = 24, strokeWidth, ...props }: IconProps) {
    return createElement(Icon, {
      width: size,
      height: size,
      ...(strokeWidth !== undefined ? { strokeWidth } : {}),
      ...props,
    });
  };
}

import {
  WarningCircle as IconoirAlertCircle,
  WarningTriangle as IconoirAlertTriangle,
  ArrowDownRight as IconoirArrowDownRight,
  ArrowLeft as IconoirArrowLeft,
  ArrowSeparateVertical as IconoirArrowLeftRight,
  ArrowRight as IconoirArrowRight,
  ArrowSeparateVertical as IconoirArrowUpDown,
  ArrowUpRight as IconoirArrowUpRight,
  BadgeCheck as IconoirBadgeCheck,
  XmarkCircle as IconoirBan,
  Coins as IconoirBanknote,
  StatsReport as IconoirBarChart3,
  Barcode as IconoirBarcode,
  Bell as IconoirBell,
  Box as IconoirBoxes,
  Building as IconoirBuilding2,
  BirthdayCake as IconoirCake,
  Calendar as IconoirCalendar,
  Calendar as IconoirCalendarDays,
  Camera as IconoirCamera,
  Check as IconoirCheck,
  CheckCircle as IconoirCheckCircle2,
  Check as IconoirCheckIcon,
  NavArrowDown as IconoirChevronDown,
  NavArrowDown as IconoirChevronDownIcon,
  NavArrowLeft as IconoirChevronLeft,
  NavArrowLeft as IconoirChevronLeftIcon,
  NavArrowRight as IconoirChevronRight,
  NavArrowRight as IconoirChevronRightIcon,
  NavArrowUp as IconoirChevronUp,
  NavArrowUp as IconoirChevronUpIcon,
  ArrowSeparateVertical as IconoirChevronsUpDown,
  ClipboardCheck as IconoirClipboardCheck,
  List as IconoirClipboardList,
  Clock as IconoirClock,
  CoffeeCup as IconoirCoffee,
  Cookie as IconoirCookie,
  Copy as IconoirCopy,
  CreditCard as IconoirCreditCard,
  Crown as IconoirCrown,
  Dollar as IconoirDollarSign,
  Download as IconoirDownload,
  EditPencil as IconoirEdit3,
  OpenNewWindow as IconoirExternalLink,
  Eye as IconoirEye,
  EyeClosed as IconoirEyeOff,
  Page as IconoirFileText,
  Filter as IconoirFilter,
  FireFlame as IconoirFlame,
  ClockRotateRight as IconoirHistory,
  MediaImage as IconoirImage,
  MediaImagePlus as IconoirImagePlus,
  Archive as IconoirInbox,
  InfoCircle as IconoirInfo,
  Box as IconoirLayers,
  LayoutLeft as IconoirLayoutDashboard,
  ViewGrid as IconoirLayoutGrid,
  Refresh as IconoirLoader2,
  Lock as IconoirLock,
  LogOut as IconoirLogOut,
  Mail as IconoirMail,
  MapPin as IconoirMapPin,
  Menu as IconoirMenu,
  ChatBubble as IconoirMessageCircle,
  Minus as IconoirMinus,
  HalfMoon as IconoirMoon,
  MoreHoriz as IconoirMoreHorizontal,
  MapPin as IconoirNavigation,
  Package as IconoirPackage,
  CheckCircle as IconoirPackageCheck,
  Search as IconoirPackageSearch,
  Percentage as IconoirPercent,
  Phone as IconoirPhone,
  Plus as IconoirPlus,
  Printer as IconoirPrinter,
  QrCode as IconoirQrCode,
  Page as IconoirReceipt,
  Refresh as IconoirRefreshCw,
  ClockRotateRight as IconoirRotateCcw,
  Search as IconoirSearch,
  Send as IconoirSend,
  Shield as IconoirShield,
  ShieldAlert as IconoirShieldAlert,
  ShieldCheck as IconoirShieldCheck,
  ShoppingBag as IconoirShoppingBag,
  Settings as IconoirSlidersHorizontal,
  Sparks as IconoirSparkles,
  Star as IconoirStar,
  Shop as IconoirStore,
  SunLight as IconoirSun,
  Trash as IconoirTrash2,
  GraphUp as IconoirTrendingUp,
  Truck as IconoirTruck,
  Upload as IconoirUpload,
  User as IconoirUser,
  BadgeCheck as IconoirUserCheck,
  Group as IconoirUsers,
  Cutlery as IconoirUtensilsCrossed,
  Wallet as IconoirWallet,
  Sparks as IconoirWheat,
  Xmark as IconoirX,
  XmarkCircle as IconoirXCircle,
  Xmark as IconoirXIcon,
  Flash as IconoirZap,
} from "iconoir-react";

export const AlertCircle = withIconProps(IconoirAlertCircle);
export const AlertTriangle = withIconProps(IconoirAlertTriangle);
export const ArrowDownRight = withIconProps(IconoirArrowDownRight);
export const ArrowLeft = withIconProps(IconoirArrowLeft);
export const ArrowLeftRight = withIconProps(IconoirArrowLeftRight);
export const ArrowRight = withIconProps(IconoirArrowRight);
export const ArrowUpDown = withIconProps(IconoirArrowUpDown);
export const ArrowUpRight = withIconProps(IconoirArrowUpRight);
export const BadgeCheck = withIconProps(IconoirBadgeCheck);
export const Ban = withIconProps(IconoirBan);
export const Banknote = withIconProps(IconoirBanknote);
export const BarChart3 = withIconProps(IconoirBarChart3);
export const Barcode = withIconProps(IconoirBarcode);
export const Bell = withIconProps(IconoirBell);
export const Boxes = withIconProps(IconoirBoxes);
export const Building2 = withIconProps(IconoirBuilding2);
export const Cake = withIconProps(IconoirCake);
export const Calendar = withIconProps(IconoirCalendar);
export const CalendarDays = withIconProps(IconoirCalendarDays);
export const Camera = withIconProps(IconoirCamera);
export const Check = withIconProps(IconoirCheck);
export const CheckCircle2 = withIconProps(IconoirCheckCircle2);
export const CheckIcon = withIconProps(IconoirCheckIcon);
export const ChevronDown = withIconProps(IconoirChevronDown);
export const ChevronDownIcon = withIconProps(IconoirChevronDownIcon);
export const ChevronLeft = withIconProps(IconoirChevronLeft);
export const ChevronLeftIcon = withIconProps(IconoirChevronLeftIcon);
export const ChevronRight = withIconProps(IconoirChevronRight);
export const ChevronRightIcon = withIconProps(IconoirChevronRightIcon);
export const ChevronUp = withIconProps(IconoirChevronUp);
export const ChevronUpIcon = withIconProps(IconoirChevronUpIcon);
export const ChevronsUpDown = withIconProps(IconoirChevronsUpDown);
export const ClipboardCheck = withIconProps(IconoirClipboardCheck);
export const ClipboardList = withIconProps(IconoirClipboardList);
export const Clock = withIconProps(IconoirClock);
export const Coffee = withIconProps(IconoirCoffee);
export const Cookie = withIconProps(IconoirCookie);
export const Copy = withIconProps(IconoirCopy);
export const CreditCard = withIconProps(IconoirCreditCard);
export const Crown = withIconProps(IconoirCrown);
export const DollarSign = withIconProps(IconoirDollarSign);
export const Download = withIconProps(IconoirDownload);
export const Edit3 = withIconProps(IconoirEdit3);
export const ExternalLink = withIconProps(IconoirExternalLink);
export const Eye = withIconProps(IconoirEye);
export const EyeOff = withIconProps(IconoirEyeOff);
export const FileText = withIconProps(IconoirFileText);
export const Filter = withIconProps(IconoirFilter);
export const Flame = withIconProps(IconoirFlame);
export const History = withIconProps(IconoirHistory);
export const Image = withIconProps(IconoirImage);
export const ImagePlus = withIconProps(IconoirImagePlus);
export const Inbox = withIconProps(IconoirInbox);
export const Info = withIconProps(IconoirInfo);
export const Layers = withIconProps(IconoirLayers);
export const LayoutDashboard = withIconProps(IconoirLayoutDashboard);
export const LayoutGrid = withIconProps(IconoirLayoutGrid);
export const Loader2 = withIconProps(IconoirLoader2);
export const Lock = withIconProps(IconoirLock);
export const LogOut = withIconProps(IconoirLogOut);
export const Mail = withIconProps(IconoirMail);
export const MapPin = withIconProps(IconoirMapPin);
export const Menu = withIconProps(IconoirMenu);
export const MessageCircle = withIconProps(IconoirMessageCircle);
export const Minus = withIconProps(IconoirMinus);
export const Moon = withIconProps(IconoirMoon);
export const MoreHorizontal = withIconProps(IconoirMoreHorizontal);
export const Navigation = withIconProps(IconoirNavigation);
export const Package = withIconProps(IconoirPackage);
export const PackageCheck = withIconProps(IconoirPackageCheck);
export const PackageSearch = withIconProps(IconoirPackageSearch);
export const Percent = withIconProps(IconoirPercent);
export const Phone = withIconProps(IconoirPhone);
export const Plus = withIconProps(IconoirPlus);
export const Printer = withIconProps(IconoirPrinter);
export const QrCode = withIconProps(IconoirQrCode);
export const Receipt = withIconProps(IconoirReceipt);
export const RefreshCw = withIconProps(IconoirRefreshCw);
export const RotateCcw = withIconProps(IconoirRotateCcw);
export const Search = withIconProps(IconoirSearch);
export const Send = withIconProps(IconoirSend);
export const Shield = withIconProps(IconoirShield);
export const ShieldAlert = withIconProps(IconoirShieldAlert);
export const ShieldCheck = withIconProps(IconoirShieldCheck);
export const ShoppingBag = withIconProps(IconoirShoppingBag);
export const SlidersHorizontal = withIconProps(IconoirSlidersHorizontal);
export const Sparkles = withIconProps(IconoirSparkles);
export const Star = withIconProps(IconoirStar);
export const Store = withIconProps(IconoirStore);
export const Sun = withIconProps(IconoirSun);
export const Trash2 = withIconProps(IconoirTrash2);
export const TrendingUp = withIconProps(IconoirTrendingUp);
export const Truck = withIconProps(IconoirTruck);
export const Upload = withIconProps(IconoirUpload);
export const User = withIconProps(IconoirUser);
export const UserCheck = withIconProps(IconoirUserCheck);
export const Users = withIconProps(IconoirUsers);
export const UtensilsCrossed = withIconProps(IconoirUtensilsCrossed);
export const Wallet = withIconProps(IconoirWallet);
export const Wheat = withIconProps(IconoirWheat);
export const X = withIconProps(IconoirX);
export const XCircle = withIconProps(IconoirXCircle);
export const XIcon = withIconProps(IconoirXIcon);
export const Zap = withIconProps(IconoirZap);
