import { defineTranslations } from "@getpaseo/plugin/client";
import { I18nManager, Platform } from "react-native";
import { DI_PASEO, LINGUA, memoria } from "./memoria";
import { avvisa } from "./posto";

const en = {
  edit: "Edit sidebar",
  done: "Done",
  reset: "Reset",
  undo: "Undo",
  new: "New",
  newGroup: "New group",
  bottom: "Bottom",
  bottomBar: "Bottom bar",
  hidden: "Hidden",
  hide: "Hide",
  drop: "Drop a plugin here",
  untitled: "Untitled",
  groupName: "Group name",
  removeGroup: "Remove group",
  drag: "Drag",
  collapse: "Collapse",
  keepOpen: "Keep open",
  up: "Move up",
  down: "Move down",
  before: "Move back",
  after: "Move forward",
  moveTo: "Move to",
  size: "Size",
  mini: "Mini",
  icon: "Icon",
  half: "Half",
  row: "Row",
  card: "Card",
  language: "Language",
  auto: "Same as Paseo",
  back: "Back",
  closeMenu: "Close menu",
  help: "Drag tiles and groups to rearrange your sidebar. Right-click a tile to change its size or move it.",
  helpPhone: "Hold a tile or a group for its menu. Choose Edit sidebar there, then drag everything where you want it.",
};
type Testi = typeof en;
export type Chiave = keyof Testi;

const it: Testi = {
  edit: "Modifica la barra",
  done: "Fine",
  reset: "Torna all’inizio",
  undo: "Annulla",
  new: "Nuovo",
  newGroup: "Nuovo gruppo",
  bottom: "In fondo",
  bottomBar: "In fondo alla barra",
  hidden: "Nascosti",
  hide: "Nascondi",
  drop: "Trascina qui un plugin",
  untitled: "Senza nome",
  groupName: "Nome del gruppo",
  removeGroup: "Togli il gruppo",
  drag: "Trascina",
  collapse: "Chiudi",
  keepOpen: "Tieni aperto",
  up: "Porta su",
  down: "Porta giù",
  before: "Porta prima",
  after: "Porta dopo",
  moveTo: "Sposta in",
  size: "Grandezza",
  mini: "Mini",
  icon: "Icona",
  half: "Mezza",
  row: "Riga",
  card: "Scheda",
  language: "Lingua",
  auto: "Come Paseo",
  back: "Indietro",
  closeMenu: "Chiudi il menu",
  help: "Trascina plugin e gruppi per sistemare la barra laterale. Col tasto destro su un plugin ne cambi grandezza e posto.",
  helpPhone: "Tieni premuto un plugin o un gruppo per aprire il suo menu. Da lì tocca Modifica la barra e trascina tutto dove vuoi.",
};
const es: Testi = {
  edit: "Editar la barra",
  done: "Listo",
  reset: "Restablecer",
  undo: "Deshacer",
  new: "Nuevo",
  newGroup: "Grupo nuevo",
  bottom: "Abajo",
  bottomBar: "Barra inferior",
  hidden: "Ocultos",
  hide: "Ocultar",
  drop: "Suelta aquí un plugin",
  untitled: "Sin nombre",
  groupName: "Nombre del grupo",
  removeGroup: "Quitar grupo",
  drag: "Arrastrar",
  collapse: "Contraer",
  keepOpen: "Mantener abierto",
  up: "Subir",
  down: "Bajar",
  before: "Mover atrás",
  after: "Mover adelante",
  moveTo: "Mover a",
  size: "Tamaño",
  mini: "Mini",
  icon: "Icono",
  half: "Mitad",
  row: "Fila",
  card: "Tarjeta",
  language: "Idioma",
  auto: "Igual que Paseo",
  back: "Volver",
  closeMenu: "Cerrar el menú",
  help: "Arrastra plugins y grupos para ordenar la barra lateral. Haz clic derecho en un plugin para cambiar su tamaño o moverlo.",
  helpPhone: "Mantén pulsado un plugin o un grupo para abrir su menú. Elige Editar la barra y arrastra todo adonde quieras.",
};
const de: Testi = {
  edit: "Leiste bearbeiten",
  done: "Fertig",
  reset: "Zurücksetzen",
  undo: "Rückgängig",
  new: "Neu",
  newGroup: "Neue Gruppe",
  bottom: "Unten",
  bottomBar: "Untere Leiste",
  hidden: "Versteckt",
  hide: "Ausblenden",
  drop: "Plugin hier ablegen",
  untitled: "Ohne Namen",
  groupName: "Name der Gruppe",
  removeGroup: "Gruppe entfernen",
  drag: "Ziehen",
  collapse: "Einklappen",
  keepOpen: "Offen halten",
  up: "Nach oben",
  down: "Nach unten",
  before: "Weiter nach vorn",
  after: "Weiter nach hinten",
  moveTo: "Verschieben nach",
  size: "Größe",
  mini: "Mini",
  icon: "Symbol",
  half: "Halb",
  row: "Zeile",
  card: "Karte",
  language: "Sprache",
  auto: "Wie Paseo",
  back: "Zurück",
  closeMenu: "Menü schließen",
  help: "Ziehe Plugins und Gruppen, um die Seitenleiste zu ordnen. Per Rechtsklick änderst du Größe und Platz eines Plugins.",
  helpPhone: "Halte ein Plugin oder eine Gruppe gedrückt, um das Menü zu öffnen. Wähle dort Leiste bearbeiten und ziehe alles an seinen Platz.",
};
const fr: Testi = {
  edit: "Modifier la barre",
  done: "Terminé",
  reset: "Réinitialiser",
  undo: "Annuler",
  new: "Nouveau",
  newGroup: "Nouveau groupe",
  bottom: "En bas",
  bottomBar: "Barre du bas",
  hidden: "Masqués",
  hide: "Masquer",
  drop: "Déposez un plugin ici",
  untitled: "Sans nom",
  groupName: "Nom du groupe",
  removeGroup: "Retirer le groupe",
  drag: "Glisser",
  collapse: "Réduire",
  keepOpen: "Garder ouvert",
  up: "Monter",
  down: "Descendre",
  before: "Reculer",
  after: "Avancer",
  moveTo: "Déplacer vers",
  size: "Taille",
  mini: "Mini",
  icon: "Icône",
  half: "Moitié",
  row: "Ligne",
  card: "Carte",
  language: "Langue",
  auto: "Comme Paseo",
  back: "Retour",
  closeMenu: "Fermer le menu",
  help: "Glissez les plugins et les groupes pour organiser la barre latérale. Un clic droit sur un plugin change sa taille ou sa place.",
  helpPhone: "Maintenez un plugin ou un groupe pour ouvrir son menu. Choisissez Modifier la barre, puis glissez tout où vous voulez.",
};
const ptBR: Testi = {
  edit: "Editar a barra",
  done: "Pronto",
  reset: "Redefinir",
  undo: "Desfazer",
  new: "Novo",
  newGroup: "Novo grupo",
  bottom: "Embaixo",
  bottomBar: "Barra inferior",
  hidden: "Ocultos",
  hide: "Ocultar",
  drop: "Solte um plugin aqui",
  untitled: "Sem nome",
  groupName: "Nome do grupo",
  removeGroup: "Remover grupo",
  drag: "Arrastar",
  collapse: "Recolher",
  keepOpen: "Manter aberto",
  up: "Mover para cima",
  down: "Mover para baixo",
  before: "Mover para trás",
  after: "Mover para a frente",
  moveTo: "Mover para",
  size: "Tamanho",
  mini: "Mini",
  icon: "Ícone",
  half: "Metade",
  row: "Linha",
  card: "Cartão",
  language: "Idioma",
  auto: "Igual ao Paseo",
  back: "Voltar",
  closeMenu: "Fechar o menu",
  help: "Arraste plugins e grupos para organizar a barra lateral. Clique com o botão direito em um plugin para mudar o tamanho ou movê-lo.",
  helpPhone: "Segure um plugin ou um grupo para abrir o menu. Escolha Editar a barra e arraste tudo para onde quiser.",
};
const ru: Testi = {
  edit: "Настроить панель",
  done: "Готово",
  reset: "Сбросить",
  undo: "Отменить",
  new: "Новая",
  newGroup: "Новая группа",
  bottom: "Внизу",
  bottomBar: "Нижняя панель",
  hidden: "Скрытые",
  hide: "Скрыть",
  drop: "Перетащите плагин сюда",
  untitled: "Без названия",
  groupName: "Название группы",
  removeGroup: "Убрать группу",
  drag: "Перетащить",
  collapse: "Свернуть",
  keepOpen: "Не сворачивать",
  up: "Выше",
  down: "Ниже",
  before: "Назад по порядку",
  after: "Вперёд по порядку",
  moveTo: "Переместить в",
  size: "Размер",
  mini: "Мини",
  icon: "Значок",
  half: "Половина",
  row: "Строка",
  card: "Карта",
  language: "Язык",
  auto: "Как в Paseo",
  back: "Назад",
  closeMenu: "Закрыть меню",
  help: "Перетаскивайте плагины и группы, чтобы навести порядок. Правый клик по плагину меняет его размер и место.",
  helpPhone: "Удерживайте плагин или группу, чтобы открыть меню. Выберите «Настроить панель» и перетащите всё куда нужно.",
};
const ar: Testi = {
  edit: "تعديل الشريط",
  done: "تم",
  reset: "إعادة الضبط",
  undo: "تراجع",
  new: "جديد",
  newGroup: "مجموعة جديدة",
  bottom: "الأسفل",
  bottomBar: "الشريط السفلي",
  hidden: "المخفية",
  hide: "إخفاء",
  drop: "أفلت إضافة هنا",
  untitled: "بلا اسم",
  groupName: "اسم المجموعة",
  removeGroup: "إزالة المجموعة",
  drag: "سحب",
  collapse: "طي",
  keepOpen: "إبقاء مفتوحة",
  up: "نقل للأعلى",
  down: "نقل للأسفل",
  before: "نقل للخلف",
  after: "نقل للأمام",
  moveTo: "نقل إلى",
  size: "الحجم",
  mini: "مصغر",
  icon: "أيقونة",
  half: "نصف",
  row: "صف",
  card: "بطاقة",
  language: "اللغة",
  auto: "مثل Paseo",
  back: "رجوع",
  closeMenu: "إغلاق القائمة",
  help: "اسحب الإضافات والمجموعات لترتيب الشريط الجانبي. انقر بزر الفأرة الأيمن على إضافة لتغيير حجمها أو مكانها.",
  helpPhone: "اضغط مطولًا على إضافة أو مجموعة لفتح قائمتها. اختر تعديل الشريط ثم اسحب كل شيء إلى المكان الذي تريده.",
};
const zhCN: Testi = {
  edit: "编辑侧边栏",
  done: "完成",
  reset: "重置",
  undo: "撤销",
  new: "新建",
  newGroup: "新建分组",
  bottom: "底部",
  bottomBar: "底部栏",
  hidden: "已隐藏",
  hide: "隐藏",
  drop: "将插件拖到这里",
  untitled: "未命名",
  groupName: "分组名称",
  removeGroup: "移除分组",
  drag: "拖动",
  collapse: "收起",
  keepOpen: "保持展开",
  up: "上移",
  down: "下移",
  before: "前移",
  after: "后移",
  moveTo: "移动到",
  size: "尺寸",
  mini: "迷你",
  icon: "图标",
  half: "半宽",
  row: "整行",
  card: "卡片",
  language: "语言",
  auto: "跟随 Paseo",
  back: "返回",
  closeMenu: "关闭菜单",
  help: "拖动插件和分组来整理侧边栏。右键点击插件，可更改尺寸或位置。",
  helpPhone: "长按插件或分组打开菜单，选择“编辑侧边栏”，然后把它们拖到想要的位置。",
};
const ja: Testi = {
  edit: "サイドバーを編集",
  done: "完了",
  reset: "リセット",
  undo: "元に戻す",
  new: "新規",
  newGroup: "新しいグループ",
  bottom: "下部",
  bottomBar: "下部バー",
  hidden: "非表示",
  hide: "隠す",
  drop: "ここにドロップ",
  untitled: "名称未設定",
  groupName: "グループ名",
  removeGroup: "グループを削除",
  drag: "ドラッグ",
  collapse: "折りたたむ",
  keepOpen: "開いたままにする",
  up: "上へ移動",
  down: "下へ移動",
  before: "前へ移動",
  after: "後ろへ移動",
  moveTo: "移動先",
  size: "サイズ",
  mini: "ミニ",
  icon: "アイコン",
  half: "半分",
  row: "行",
  card: "カード",
  language: "言語",
  auto: "Paseo と同じ",
  back: "戻る",
  closeMenu: "メニューを閉じる",
  help: "プラグインやグループをドラッグして整理できます。右クリックで、サイズや場所を変更できます。",
  helpPhone: "プラグインやグループを長押しするとメニューが開きます。「サイドバーを編集」を選ぶと、ドラッグで自由に並べ替えられます。",
};
const ko: Testi = {
  edit: "사이드바 편집",
  done: "완료",
  reset: "초기화",
  undo: "실행 취소",
  new: "새로",
  newGroup: "새 그룹",
  bottom: "하단",
  bottomBar: "하단 바",
  hidden: "숨김",
  hide: "숨기기",
  drop: "여기에 놓으세요",
  untitled: "이름 없음",
  groupName: "그룹 이름",
  removeGroup: "그룹 제거",
  drag: "끌기",
  collapse: "접기",
  keepOpen: "열어 두기",
  up: "위로 이동",
  down: "아래로 이동",
  before: "앞으로 이동",
  after: "뒤로 이동",
  moveTo: "이동 위치",
  size: "크기",
  mini: "미니",
  icon: "아이콘",
  half: "절반",
  row: "한 줄",
  card: "카드",
  language: "언어",
  auto: "Paseo와 동일",
  back: "뒤로",
  closeMenu: "메뉴 닫기",
  help: "플러그인과 그룹을 끌어 사이드바를 정리하세요. 마우스 오른쪽 버튼으로 크기와 위치를 바꿀 수 있습니다.",
  helpPhone: "플러그인이나 그룹을 길게 누르면 메뉴가 열립니다. 사이드바 편집을 선택한 뒤 원하는 곳으로 끌어 옮기세요.",
};

const TUTTE = { ar, de, en, es, fr, it, ja, ko, "pt-BR": ptBR, ru, "zh-CN": zhCN };
export type Lingua = keyof typeof TUTTE;
export const LINGUE: { lingua: Lingua; nome: string }[] = [
  { lingua: "ar", nome: "العربية" },
  { lingua: "de", nome: "Deutsch" },
  { lingua: "en", nome: "English" },
  { lingua: "es", nome: "Español" },
  { lingua: "fr", nome: "Français" },
  { lingua: "it", nome: "Italiano" },
  { lingua: "ja", nome: "日本語" },
  { lingua: "ko", nome: "한국어" },
  { lingua: "pt-BR", nome: "Português" },
  { lingua: "ru", nome: "Русский" },
  { lingua: "zh-CN", nome: "简体中文" },
];

// Per i titoli che disegna Paseo, che seguono la sua lingua.
export const messaggi = defineTranslations({ resources: TUTTE });

// Nel telefono la lingua arriva come «it_IT».
const { navigator } = globalThis as { navigator?: { languages?: readonly string[] } };
const delDispositivo = (): readonly string[] =>
  navigator?.languages ?? [I18nManager.getConstants().localeIdentifier?.replaceAll("_", "-") ?? ""];

const nota = (l: unknown): Lingua | null => (typeof l === "string" && l in TUTTE ? (l as Lingua) : null);

let scelta: Lingua | null | undefined;
export const rileggiLingua = (): void => void (scelta = undefined);
export function linguaScelta(): Lingua | null {
  if (scelta === undefined) {
    try {
      scelta = nota(memoria?.getItem(LINGUA));
    } catch {
      scelta = null;
    }
  }
  return scelta;
}
export function scegliLingua(lingua: Lingua | null): void {
  scelta = lingua;
  try {
    if (lingua) memoria?.setItem(LINGUA, lingua);
    else memoria?.removeItem(LINGUA);
  } catch {
    // Memoria del browser vietata: vale fino alla chiusura.
  }
  avvisa();
}

// Quando Paseo segue il dispositivo e non ne conosce la lingua ripiega sull'inglese. Se la sappiamo noi, si usa quella.
const SOLO_NOSTRE: Lingua[] = ["de", "it"];
export function automatica(diPaseo: string, seguonoIlDispositivo: boolean, delDispositivo: readonly string[]): Lingua {
  const prima = nota(delDispositivo[0]?.split("-")[0]);
  if (diPaseo === "en" && seguonoIlDispositivo && prima && SOLO_NOSTRE.includes(prima)) return prima;
  return nota(diPaseo) ?? "en";
}

let diPaseo: () => string = () => "en";
export const ascoltaPaseo = (leggi: () => string): void => void (diPaseo = leggi);

function daSistema(): boolean {
  try {
    const { language } = JSON.parse(memoria?.getItem(DI_PASEO) ?? "{}") as { language?: string };
    return (language ?? "system") === "system";
  } catch {
    return false;
  }
}

export const lingua = (): Lingua => linguaScelta() ?? automatica(diPaseo(), daSistema(), delDispositivo());
export const t = (chiave: Chiave): string => TUTTE[lingua()][chiave];
export const verso = (): "rtl" | "ltr" => (lingua() === "ar" ? "rtl" : "ltr");

// Le due zone speciali non hanno un nome salvato, così cambiano con la lingua.
export const nomeDi = ({ id, nome }: { id: string; nome: string }): string =>
  id === "fondo" ? t("bottomBar") : id === "nascosti" ? t("hidden") : nome || t("untitled");

// Il nome di un plugin può essere in un alfabeto diverso da quello dell’interfaccia: si allinea comunque dalla parte giusta.
// Su iPhone React Native scambia già da solo destra e sinistra.
export const lato = (): "right" | "left" => (verso() === "rtl" && Platform.OS !== "ios" ? "right" : "left");
