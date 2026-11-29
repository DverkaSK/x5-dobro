/**
 * Иконки интерфейса — набор Phosphor (phosphoricons.com, лицензия MIT).
 * Один набор и одна толщина: bold для кнопок, fill — для активного состояния.
 * Декоративные: подпись всегда рядом текстом, поэтому aria-hidden.
 */
import type { Icon as PhIcon, IconWeight } from '@phosphor-icons/react'
import {
  ArrowCounterClockwise,
  ArrowDown,
  ArrowsDownUp,
  ArrowUp,
  DotsSixVertical,
  ArrowSquareOut,
  BookOpenText,
  Basket,
  CaretLeft,
  CaretRight,
  Check,
  Play,
  CookingPot,
  CreditCard,
  Crosshair,
  DownloadSimple,
  House,
  Info,
  LinkSimple,
  ListChecks,
  MagnifyingGlass,
  MapPin,
  MapTrifold,
  Minus,
  NotePencil,
  Phone,
  Plus,
  Printer,
  Question,
  ShareNetwork,
  ShoppingCart,
  SlidersHorizontal,
  SpeakerHigh,
  Stop,
  Storefront,
  Trash,
  Users,
  Wallet,
  Warning,
  X,
} from '@phosphor-icons/react'

const icon = (I: PhIcon, weight: IconWeight = 'bold') =>
  function Icon({ filled }: { filled?: boolean }) {
    return <I aria-hidden="true" focusable="false" weight={filled ? 'fill' : weight} />
  }

export const IconBack = icon(CaretLeft)
export const IconSpeaker = icon(SpeakerHigh)
export const IconStop = icon(Stop, 'fill')
export const IconGear = icon(SlidersHorizontal)
export const IconPot = icon(CookingPot)
export const IconList = icon(ListChecks)
export const IconCart = icon(ShoppingCart)
export const IconBasket = icon(Basket)
export const IconPeople = icon(Users)
export const IconBook = icon(NotePencil)
export const IconRecipe = icon(BookOpenText)
export const IconCheck = icon(Check)
export const IconQuestion = icon(Question)
export const IconPhone = icon(Phone)
export const IconPrint = icon(Printer)
export const IconShare = icon(ShareNetwork)
export const IconCard = icon(CreditCard)
export const IconPlus = icon(Plus)
export const IconMinus = icon(Minus)
export const IconX = icon(X)
export const IconChevron = icon(CaretRight)
export const IconHome = icon(House)
export const IconWallet = icon(Wallet)
export const IconStore = icon(Storefront)
export const IconUndo = icon(ArrowCounterClockwise)
export const IconLink = icon(LinkSimple)
export const IconExternal = icon(ArrowSquareOut)
export const IconAlert = icon(Warning)
export const IconDownload = icon(DownloadSimple)
export const IconSearch = icon(MagnifyingGlass)
export const IconInfo = icon(Info)
export const IconPin = icon(MapPin)
export const IconMap = icon(MapTrifold)
export const IconLocate = icon(Crosshair)
export const IconUp = icon(ArrowUp)
export const IconDown = icon(ArrowDown)
export const IconGrip = icon(DotsSixVertical)
export const IconTrash = icon(Trash)
export const IconMove = icon(ArrowsDownUp)
export const IconPlay = icon(Play)
