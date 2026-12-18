import { accountGalleryEntry } from '../entries/AccountEntry'
import { articleGalleryEntry } from '../entries/ArticleEntry'
import { avatarGalleryEntry } from '../entries/AvatarEntry'
import { badgeGalleryEntry } from '../entries/BadgeEntry'
import { buttonGalleryEntry } from '../entries/ButtonEntry'
import { catalogueGalleryEntry } from '../entries/CatalogueEntry'
import { carouselDotsGalleryEntry } from '../entries/CarouselDotsEntry'
import { checkboxGalleryEntry } from '../entries/CheckboxEntry'
import { chipGalleryEntry } from '../entries/ChipEntry'
import { dialogGalleryEntry } from '../entries/DialogEntry'
import { dividerGalleryEntry } from '../entries/DividerEntry'
import { footerGalleryEntry } from '../entries/FooterEntry'
import { footerFoundationsGalleryEntry } from '../entries/FooterFoundationsEntry'
import { headerGalleryEntry } from '../entries/HeaderEntry'
import { iconButtonGalleryEntry } from '../entries/IconButtonEntry'
import { navLinkGalleryEntry } from '../entries/NavLinkEntry'
import { noticeGalleryEntry } from '../entries/NoticeEntry'
import { popoverGalleryEntry } from '../entries/PopoverEntry'
import { pageTextureGalleryEntry } from '../entries/PageTextureEntry'
import { progressBarGalleryEntry } from '../entries/ProgressBarEntry'
import { promotionsGalleryEntry } from '../entries/PromotionsEntry'
import { providersGalleryEntry } from '../entries/ProvidersEntry'
import { railGalleryEntry } from '../entries/RailEntry'
import { selectGalleryEntry } from '../entries/SelectEntry'
import { textFieldGalleryEntry } from '../entries/TextFieldEntry'
import type { GalleryEntry } from '../galleryEntry'

/**
 * The components of the gallery, from the top of the page down. To add a
 * component, write its entry file in `entries/` and add one line here.
 */
export const galleryEntries: readonly GalleryEntry[] = [
  navLinkGalleryEntry,
  buttonGalleryEntry,
  iconButtonGalleryEntry,
  badgeGalleryEntry,
  avatarGalleryEntry,
  progressBarGalleryEntry,
  carouselDotsGalleryEntry,
  railGalleryEntry,
  chipGalleryEntry,
  checkboxGalleryEntry,
  selectGalleryEntry,
  textFieldGalleryEntry,
  noticeGalleryEntry,
  dialogGalleryEntry,
  popoverGalleryEntry,
  dividerGalleryEntry,
  promotionsGalleryEntry,
  articleGalleryEntry,
  pageTextureGalleryEntry,
  headerGalleryEntry,
  accountGalleryEntry,
  footerFoundationsGalleryEntry,
  footerGalleryEntry,
  providersGalleryEntry,
  catalogueGalleryEntry,
]
