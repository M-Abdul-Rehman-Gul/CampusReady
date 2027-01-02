import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

type PackItem = {
  id: string;
  name: string;
  course: string;
  days: number[];
};

type TabName = "today" | "items" | "week";
type DraftItem = Omit<PackItem, "id">;

const STORAGE_KEY = "@campusready/items-v1";
const DAYS = [
  { id: 0, short: "Sun", full: "Sunday" },
  { id: 1, short: "Mon", full: "Monday" },
  { id: 2, short: "Tue", full: "Tuesday" },
  { id: 3, short: "Wed", full: "Wednesday" },
  { id: 4, short: "Thu", full: "Thursday" },
  { id: 5, short: "Fri", full: "Friday" },
  { id: 6, short: "Sat", full: "Saturday" },
];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const PALETTE = {
  ink: "#183142",
  muted: "#71818B",
  background: "#F4F7F5",
  white: "#FFFFFF",
  mint: "#DDF3E9",
  green: "#1C765A",
  line: "#E5ECE8",
  coral: "#F5A38C",
  navy: "#24465B",
  paleBlue: "#E8F0F5",
  danger: "#B0473C",
};

const STARTER_ITEMS: PackItem[] = [
  {
    id: "starter-bottle",
    name: "Water bottle",
    course: "Every day",
    days: ALL_DAYS,
  },
  { id: "starter-id", name: "Student ID", course: "Every day", days: ALL_DAYS },
  {
    id: "starter-notebook",
    name: "Lab notebook",
    course: "CSE 513",
    days: [1, 3],
  },
  {
    id: "starter-charger",
    name: "Laptop charger",
    course: "CSE 513",
    days: [1, 3, 5],
  },
];

function dayName(dayId: number, full = false) {
  const day = DAYS.find((entry) => entry.id === dayId);
  return full ? (day?.full ?? "Day") : (day?.short ?? "Day");
}

function daysLabel(days: number[]) {
  if (days.length === 7) return "Every day";
  if (days.length === 0) return "No days selected";
  return WEEK_ORDER.filter((day) => days.includes(day))
    .map((day) => dayName(day))
    .join(", ");
}

function makeItemId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [tab, setTab] = useState<TabName>("today");
  const [selectedDay, setSelectedDay] = useState(() => new Date().getDay());
  const [items, setItems] = useState<PackItem[]>([]);
  const [checkedByDay, setCheckedByDay] = useState<Record<number, string[]>>(
    {},
  );
  const [loaded, setLoaded] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let mounted = true;
    async function loadItems() {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (!mounted) return;
        if (raw === null) {
          setItems(STARTER_ITEMS);
          await AsyncStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(STARTER_ITEMS),
          );
        } else {
          const saved: unknown = JSON.parse(raw);
          if (!Array.isArray(saved))
            throw new Error("Stored list was not an array.");
          setItems(saved as PackItem[]);
        }
      } catch {
        if (mounted) {
          setItems([]);
          setMessage(
            "Saved items could not be loaded. You can still use this screen for now.",
          );
        }
      } finally {
        if (mounted) setLoaded(true);
      }
    }
    void loadItems();
    return () => {
      mounted = false;
    };
  }, []);

  const todayItems = useMemo(
    () => items.filter((item) => item.days.includes(selectedDay)),
    [items, selectedDay],
  );
  const checkedIds = checkedByDay[selectedDay] ?? [];
  const checkedCount = todayItems.filter((item) =>
    checkedIds.includes(item.id),
  ).length;

  async function saveItems(nextItems: PackItem[]) {
    setItems(nextItems);
    setMessage("");
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextItems));
    } catch {
      setMessage(
        "The list changed on screen, but could not be saved on this device.",
      );
    }
  }

  function addItem(draft: DraftItem) {
    const nextItem: PackItem = { ...draft, id: makeItemId() };
    void saveItems([nextItem, ...items]);
    setModalOpen(false);
    setTab("items");
  }

  function removeItem(id: string) {
    void saveItems(items.filter((item) => item.id !== id));
    setCheckedByDay((current) => {
      const next = { ...current };
      for (const key of Object.keys(next)) {
        next[Number(key)] = next[Number(key)].filter(
          (checkedId) => checkedId !== id,
        );
      }
      return next;
    });
  }

  function toggleReady(id: string) {
    setCheckedByDay((current) => {
      const nextDay = new Set(current[selectedDay] ?? []);
      if (nextDay.has(id)) nextDay.delete(id);
      else nextDay.add(id);
      return { ...current, [selectedDay]: Array.from(nextDay) };
    });
  }

  function openAddItem(day = selectedDay) {
    setSelectedDay(day);
    setModalOpen(true);
  }

  return (
    <View style={styles.app}>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.brandHeader}>
          <View>
            <Text style={styles.brand}>CAMPUSREADY</Text>
            <Text style={styles.brandCaption}>Your everyday pack list</Text>
          </View>
          <View style={styles.logoCircle}>
            <Text style={styles.logoText}>CR</Text>
          </View>
        </View>

        {message ? (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>{message}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setMessage("")}
            >
              <Text style={styles.dismiss}>Dismiss</Text>
            </Pressable>
          </View>
        ) : null}

        {!loaded ? (
          <View style={styles.loading}>
            <Text style={styles.loadingTitle}>Getting your list ready…</Text>
          </View>
        ) : tab === "today" ? (
          <TodayScreen
            selectedDay={selectedDay}
            items={todayItems}
            checkedIds={checkedIds}
            checkedCount={checkedCount}
            onSelectDay={setSelectedDay}
            onToggle={toggleReady}
            onAdd={() => openAddItem(selectedDay)}
          />
        ) : tab === "items" ? (
          <ItemsScreen
            items={items}
            onAdd={() => openAddItem()}
            onRemove={removeItem}
          />
        ) : (
          <WeekScreen
            items={items}
            selectedDay={selectedDay}
            onSelectDay={(day) => {
              setSelectedDay(day);
              setTab("today");
            }}
          />
        )}

        <NavigationBar activeTab={tab} onChange={setTab} />
        <AddItemModal
          visible={modalOpen}
          initialDay={selectedDay}
          onClose={() => setModalOpen(false)}
          onSave={addItem}
        />
      </SafeAreaView>
    </View>
  );
}

function TodayScreen(props: {
  selectedDay: number;
  items: PackItem[];
  checkedIds: string[];
  checkedCount: number;
  onSelectDay: (day: number) => void;
  onToggle: (id: string) => void;
  onAdd: () => void;
}) {
  const {
    selectedDay,
    items,
    checkedIds,
    checkedCount,
    onSelectDay,
    onToggle,
    onAdd,
  } = props;
  const progress = items.length
    ? Math.round((checkedCount / items.length) * 100)
    : 0;

  return (
    <ScrollView
      contentContainerStyle={styles.screenContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.titleRow}>
        <View>
          <Text style={styles.eyebrow}>PLAN A LITTLE. FORGET LESS.</Text>
          <Text style={styles.screenTitle}>Today</Text>
        </View>
        <View style={styles.datePill}>
          <Text style={styles.datePillText}>
            {new Date().toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            })}
          </Text>
        </View>
      </View>

      <View style={styles.dayPicker}>
        {WEEK_ORDER.map((day) => (
          <Pressable
            key={day}
            accessibilityRole="button"
            accessibilityLabel={`Show ${dayName(day, true)}`}
            accessibilityState={{ selected: day === selectedDay }}
            onPress={() => onSelectDay(day)}
            style={[
              styles.dayButton,
              day === selectedDay && styles.dayButtonActive,
            ]}
          >
            <Text
              style={[
                styles.dayButtonText,
                day === selectedDay && styles.dayButtonTextActive,
              ]}
            >
              {dayName(day)}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View style={styles.heroCopy}>
            <Text style={styles.heroKicker}>
              {dayName(selectedDay, true).toUpperCase()} CHECK-IN
            </Text>
            <Text style={styles.heroTitle}>Ready for your day?</Text>
            <Text style={styles.heroSubtitle}>
              A small check now can save a rushed trip back.
            </Text>
          </View>
          <View style={styles.bagBadge}>
            <Text style={styles.bagEmoji}>🎒</Text>
          </View>
        </View>
        <View style={styles.progressInfo}>
          <Text style={styles.progressLabel}>
            {items.length
              ? `${checkedCount} of ${items.length} packed`
              : "Nothing planned yet"}
          </Text>
          <Text style={styles.progressPercent}>{progress}%</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>
            Pack for {dayName(selectedDay, true)}
          </Text>
          <Text style={styles.sectionCaption}>Your items for this day</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onAdd}
          style={styles.smallAddButton}
        >
          <Text style={styles.smallAddText}>＋ Add</Text>
        </Pressable>
      </View>

      {items.length === 0 ? (
        <EmptyState
          title="Your list is clear"
          body="Add a class item or daily essential and it will be waiting here on the days you need it."
          actionLabel="Add an item"
          onAction={onAdd}
        />
      ) : (
        <View style={styles.packList}>
          {items.map((item) => (
            <PackRow
              key={item.id}
              item={item}
              checked={checkedIds.includes(item.id)}
              onToggle={() => onToggle(item.id)}
            />
          ))}
        </View>
      )}

      <Text style={styles.tipText}>
        TIP · Tap the check circle as you pack each item.
      </Text>
    </ScrollView>
  );
}

function PackRow(props: {
  item: PackItem;
  checked: boolean;
  onToggle: () => void;
}) {
  const { item, checked, onToggle } = props;
  return (
    <View style={[styles.packRow, checked && styles.packRowDone]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={`${checked ? "Unpack" : "Mark packed"}: ${item.name}`}
        onPress={onToggle}
        style={[styles.checkCircle, checked && styles.checkCircleDone]}
      >
        <Text style={styles.checkMark}>{checked ? "✓" : ""}</Text>
      </Pressable>
      <View style={styles.packText}>
        <Text style={[styles.packName, checked && styles.packNameDone]}>
          {item.name}
        </Text>
        <Text style={styles.packMeta}>
          {item.course || daysLabel(item.days)}
        </Text>
      </View>
      <View style={styles.itemDot} />
    </View>
  );
}

function ItemsScreen(props: {
  items: PackItem[];
  onAdd: () => void;
  onRemove: (id: string) => void;
}) {
  const { items, onAdd, onRemove } = props;
  return (
    <View style={styles.flexScreen}>
      <View style={styles.screenContentTop}>
        <Text style={styles.eyebrow}>YOUR PERSONAL CHECKLIST</Text>
        <View style={styles.titleRow}>
          <View>
            <Text style={styles.screenTitle}>My items</Text>
            <Text style={styles.subtitle}>
              {items.length} saved {items.length === 1 ? "item" : "items"}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={onAdd}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>＋ Add item</Text>
          </Pressable>
        </View>
      </View>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          items.length === 0 && styles.listEmptyContent,
        ]}
        showsVerticalScrollIndicator={false}
        renderItem={({ item, index }) => (
          <View style={styles.inventoryCard}>
            <View
              style={[
                styles.inventoryIcon,
                index % 2 === 0
                  ? styles.inventoryIconMint
                  : styles.inventoryIconBlue,
              ]}
            >
              <Text style={styles.inventoryEmoji}>
                {index % 2 === 0 ? "✦" : "▤"}
              </Text>
            </View>
            <View style={styles.inventoryText}>
              <Text style={styles.inventoryName}>{item.name}</Text>
              <Text style={styles.inventoryCourse}>
                {item.course || "Personal essential"}
              </Text>
              <Text style={styles.inventoryDays}>{daysLabel(item.days)}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Delete ${item.name}`}
              onPress={() => onRemove(item.id)}
              style={styles.removeButton}
            >
              <Text style={styles.removeButtonText}>×</Text>
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            title="No saved items"
            body="Your list is empty. Add an essential and choose the days it belongs on your pack list."
            actionLabel="Add your first item"
            onAction={onAdd}
          />
        }
        ListFooterComponent={
          items.length ? (
            <Text style={styles.footerHint}>
              Items are stored on this device.
            </Text>
          ) : undefined
        }
      />
    </View>
  );
}

function WeekScreen(props: {
  items: PackItem[];
  selectedDay: number;
  onSelectDay: (day: number) => void;
}) {
  const { items, selectedDay, onSelectDay } = props;
  return (
    <ScrollView
      contentContainerStyle={styles.screenContent}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.eyebrow}>SEE WHAT'S COMING</Text>
      <Text style={styles.screenTitle}>Your week</Text>
      <Text style={styles.subtitle}>Choose a day to open its pack list.</Text>
      <View style={styles.weekCards}>
        {WEEK_ORDER.map((day) => {
          const dayItems = items.filter((item) => item.days.includes(day));
          const isToday = day === new Date().getDay();
          return (
            <Pressable
              key={day}
              accessibilityRole="button"
              accessibilityLabel={`Open ${dayName(day, true)} pack list, ${dayItems.length} items`}
              onPress={() => onSelectDay(day)}
              style={[
                styles.weekCard,
                selectedDay === day && styles.weekCardSelected,
              ]}
            >
              <View style={styles.weekCardTop}>
                <View style={styles.weekDayTitleWrap}>
                  <Text style={styles.weekDay}>{dayName(day, true)}</Text>
                  {isToday ? <Text style={styles.todayTag}>TODAY</Text> : null}
                </View>
                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText}>{dayItems.length}</Text>
                </View>
              </View>
              {dayItems.length ? (
                <Text style={styles.weekItemPreview} numberOfLines={1}>
                  {dayItems
                    .slice(0, 2)
                    .map((item) => item.name)
                    .join("  ·  ")}
                  {dayItems.length > 2 ? `  +${dayItems.length - 2} more` : ""}
                </Text>
              ) : (
                <Text style={styles.weekEmptyText}>No items planned</Text>
              )}
              <Text style={styles.openDayLabel}>OPEN DAY →</Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

function EmptyState(props: {
  title: string;
  body: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <View style={styles.emptyCard}>
      <View style={styles.emptyIcon}>
        <Text style={styles.emptyEmoji}>✳</Text>
      </View>
      <Text style={styles.emptyTitle}>{props.title}</Text>
      <Text style={styles.emptyBody}>{props.body}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={props.onAction}
        style={styles.outlineButton}
      >
        <Text style={styles.outlineButtonText}>{props.actionLabel}</Text>
      </Pressable>
    </View>
  );
}

function NavigationBar(props: {
  activeTab: TabName;
  onChange: (tab: TabName) => void;
}) {
  const tabs: Array<{ id: TabName; icon: string; label: string }> = [
    { id: "today", icon: "◷", label: "Today" },
    { id: "items", icon: "▤", label: "Items" },
    { id: "week", icon: "▦", label: "Week" },
  ];
  return (
    <View style={styles.navigation}>
      {tabs.map((entry) => {
        const active = props.activeTab === entry.id;
        return (
          <Pressable
            key={entry.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => props.onChange(entry.id)}
            style={styles.navTab}
          >
            <Text style={[styles.navIcon, active && styles.navIconActive]}>
              {entry.icon}
            </Text>
            <Text style={[styles.navLabel, active && styles.navLabelActive]}>
              {entry.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function AddItemModal(props: {
  visible: boolean;
  initialDay: number;
  onClose: () => void;
  onSave: (draft: DraftItem) => void;
}) {
  const { visible, initialDay, onClose, onSave } = props;
  const [name, setName] = useState("");
  const [course, setCourse] = useState("");
  const [days, setDays] = useState<number[]>([initialDay]);
  const [formMessage, setFormMessage] = useState("");

  useEffect(() => {
    if (visible) {
      setName("");
      setCourse("");
      setDays([initialDay]);
      setFormMessage("");
    }
  }, [visible, initialDay]);

  function toggleDay(day: number) {
    setDays((current) =>
      current.includes(day)
        ? current.filter((entry) => entry !== day)
        : [...current, day],
    );
  }

  function save() {
    if (!name.trim()) {
      setFormMessage("Enter an item name to continue.");
      return;
    }
    if (!days.length) {
      setFormMessage("Choose at least one day.");
      return;
    }
    onSave({
      name: name.trim(),
      course: course.trim(),
      days: [...days].sort((a, b) => a - b),
    });
  }

  return (
    <Modal
      animationType="slide"
      transparent
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalDock}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <View style={styles.modalTitleRow}>
              <View>
                <Text style={styles.modalEyebrow}>
                  MAKE IT EASY TO REMEMBER
                </Text>
                <Text style={styles.modalTitle}>Add an item</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={onClose}
                style={styles.closeButton}
              >
                <Text style={styles.closeButtonText}>×</Text>
              </Pressable>
            </View>
            <Text style={styles.inputLabel}>ITEM NAME</Text>
            <TextInput
              autoFocus={false}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Design sketchbook"
              placeholderTextColor="#93A1A8"
              style={styles.textInput}
              returnKeyType="next"
              maxLength={60}
            />
            <Text style={styles.inputLabel}>CLASS OR NOTE (OPTIONAL)</Text>
            <TextInput
              value={course}
              onChangeText={setCourse}
              placeholder="e.g. Studio class"
              placeholderTextColor="#93A1A8"
              style={styles.textInput}
              maxLength={40}
            />
            <View style={styles.dayChoiceHeader}>
              <Text style={styles.inputLabel}>SHOW THIS ITEM ON</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  setDays(days.length === 7 ? [initialDay] : ALL_DAYS)
                }
              >
                <Text style={styles.everyDayButton}>
                  {days.length === 7 ? "Clear all" : "Every day"}
                </Text>
              </Pressable>
            </View>
            <View style={styles.modalDayGrid}>
              {WEEK_ORDER.map((day) => {
                const active = days.includes(day);
                return (
                  <Pressable
                    key={day}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: active }}
                    onPress={() => toggleDay(day)}
                    style={[
                      styles.modalDayButton,
                      active && styles.modalDayButtonActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.modalDayText,
                        active && styles.modalDayTextActive,
                      ]}
                    >
                      {dayName(day)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {formMessage ? (
              <Text style={styles.formMessage}>{formMessage}</Text>
            ) : null}
            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                onPress={onClose}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={save}
                style={styles.saveButton}
              >
                <Text style={styles.saveButtonText}>Save item</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: PALETTE.background },
  safeArea: { flex: 1 },
  brandHeader: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 13,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brand: {
    color: PALETTE.ink,
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 2.6,
  },
  brandCaption: {
    marginTop: 3,
    color: PALETTE.muted,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  logoCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: PALETTE.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    color: PALETTE.white,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.6,
  },
  notice: {
    marginHorizontal: 20,
    marginBottom: 6,
    borderRadius: 12,
    padding: 12,
    backgroundColor: "#FFF1EC",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  noticeText: { color: "#8D3C32", fontSize: 12, flex: 1, lineHeight: 17 },
  dismiss: { color: "#8D3C32", fontSize: 12, fontWeight: "800" },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  loadingTitle: { color: PALETTE.muted, fontSize: 15, fontWeight: "600" },
  screenContent: { paddingHorizontal: 20, paddingTop: 15, paddingBottom: 18 },
  screenContentTop: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  eyebrow: {
    color: PALETTE.green,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.5,
    marginBottom: 7,
  },
  screenTitle: {
    color: PALETTE.ink,
    fontSize: 31,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  subtitle: { color: PALETTE.muted, fontSize: 13, marginTop: 4 },
  datePill: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#DCE6E0",
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  datePillText: { color: PALETTE.ink, fontSize: 12, fontWeight: "700" },
  dayPicker: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
    marginBottom: 17,
  },
  dayButton: {
    width: 42,
    height: 39,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
  },
  dayButtonActive: { backgroundColor: PALETTE.navy },
  dayButtonText: { color: PALETTE.muted, fontSize: 12, fontWeight: "700" },
  dayButtonTextActive: { color: PALETTE.white },
  heroCard: {
    backgroundColor: PALETTE.navy,
    borderRadius: 22,
    padding: 19,
    marginBottom: 23,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  heroCopy: { flex: 1, paddingRight: 8 },
  heroKicker: {
    color: "#9DDCC1",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.4,
  },
  heroTitle: {
    color: PALETTE.white,
    fontSize: 21,
    fontWeight: "800",
    marginTop: 8,
  },
  heroSubtitle: {
    color: "#C7D5DD",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 5,
    maxWidth: 225,
  },
  bagBadge: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: "#345A6F",
    alignItems: "center",
    justifyContent: "center",
  },
  bagEmoji: { fontSize: 25 },
  progressInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 18,
    marginBottom: 8,
  },
  progressLabel: { color: "#E3EEF1", fontSize: 11, fontWeight: "700" },
  progressPercent: { color: "#A4E4C4", fontSize: 11, fontWeight: "900" },
  progressTrack: {
    height: 6,
    backgroundColor: "#456578",
    borderRadius: 5,
    overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: "#9BE0BD", borderRadius: 5 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 11,
  },
  sectionTitle: { color: PALETTE.ink, fontSize: 17, fontWeight: "800" },
  sectionCaption: { color: PALETTE.muted, fontSize: 11, marginTop: 3 },
  smallAddButton: {
    borderRadius: 13,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: PALETTE.mint,
  },
  smallAddText: { color: PALETTE.green, fontSize: 12, fontWeight: "800" },
  packList: { gap: 9 },
  packRow: {
    backgroundColor: PALETTE.white,
    borderRadius: 16,
    minHeight: 65,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#EDF1EE",
  },
  packRowDone: { backgroundColor: "#F3FAF6", borderColor: "#D6EBE0" },
  checkCircle: {
    width: 24,
    height: 24,
    borderWidth: 1.5,
    borderColor: "#B9C9C1",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  checkCircleDone: {
    backgroundColor: PALETTE.green,
    borderColor: PALETTE.green,
  },
  checkMark: {
    color: PALETTE.white,
    fontSize: 14,
    fontWeight: "900",
    lineHeight: 17,
  },
  packText: { marginLeft: 12, flex: 1 },
  packName: { color: PALETTE.ink, fontSize: 14, fontWeight: "700" },
  packNameDone: { color: PALETTE.muted, textDecorationLine: "line-through" },
  packMeta: { color: PALETTE.muted, fontSize: 11, marginTop: 3 },
  itemDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: PALETTE.coral,
    marginLeft: 8,
  },
  tipText: {
    color: "#8A979C",
    fontSize: 10,
    marginTop: 17,
    textAlign: "center",
    letterSpacing: 0.1,
  },
  flexScreen: { flex: 1 },
  primaryButton: {
    borderRadius: 14,
    backgroundColor: PALETTE.navy,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  primaryButtonText: { color: PALETTE.white, fontSize: 12, fontWeight: "800" },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 18,
    gap: 10,
  },
  listEmptyContent: { flexGrow: 1 },
  inventoryCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: PALETTE.white,
    borderRadius: 17,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E9EFEB",
  },
  inventoryIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  inventoryIconMint: { backgroundColor: PALETTE.mint },
  inventoryIconBlue: { backgroundColor: PALETTE.paleBlue },
  inventoryEmoji: { color: PALETTE.navy, fontSize: 20, fontWeight: "700" },
  inventoryText: { flex: 1, marginLeft: 12 },
  inventoryName: { color: PALETTE.ink, fontSize: 14, fontWeight: "800" },
  inventoryCourse: { color: PALETTE.muted, fontSize: 11, marginTop: 2 },
  inventoryDays: {
    color: PALETTE.green,
    fontSize: 10,
    fontWeight: "800",
    marginTop: 5,
  },
  removeButton: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#F8F1EF",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  removeButtonText: { color: PALETTE.danger, fontSize: 23, lineHeight: 25 },
  footerHint: {
    color: PALETTE.muted,
    fontSize: 11,
    textAlign: "center",
    marginTop: 15,
  },
  weekCards: { gap: 10, marginTop: 19 },
  weekCard: {
    backgroundColor: PALETTE.white,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: "#E7EEEA",
  },
  weekCardSelected: { borderColor: "#9BCBB4", backgroundColor: "#FAFDFC" },
  weekCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  weekDayTitleWrap: { flexDirection: "row", alignItems: "center", gap: 8 },
  weekDay: { color: PALETTE.ink, fontSize: 14, fontWeight: "800" },
  todayTag: {
    color: PALETTE.green,
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.8,
    backgroundColor: PALETTE.mint,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  countBadge: {
    backgroundColor: PALETTE.paleBlue,
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  countBadgeText: { color: PALETTE.navy, fontSize: 11, fontWeight: "900" },
  weekItemPreview: { color: "#536B77", fontSize: 11, marginTop: 8 },
  weekEmptyText: { color: "#9AA6AB", fontSize: 11, marginTop: 8 },
  openDayLabel: {
    color: PALETTE.green,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.7,
    marginTop: 11,
  },
  emptyCard: {
    flex: 1,
    backgroundColor: PALETTE.white,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 28,
    borderWidth: 1,
    borderColor: "#E8EFEB",
    minHeight: 210,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: PALETTE.mint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 13,
  },
  emptyEmoji: { color: PALETTE.green, fontSize: 23, fontWeight: "900" },
  emptyTitle: {
    color: PALETTE.ink,
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
  },
  emptyBody: {
    color: PALETTE.muted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
    marginTop: 7,
    maxWidth: 275,
  },
  outlineButton: {
    borderWidth: 1,
    borderColor: "#BDDCCE",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 17,
  },
  outlineButtonText: { color: PALETTE.green, fontSize: 12, fontWeight: "800" },
  navigation: {
    height: 66,
    backgroundColor: PALETTE.white,
    borderTopWidth: 1,
    borderTopColor: PALETTE.line,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    paddingBottom: 3,
  },
  navTab: {
    minWidth: 70,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  navIcon: { color: "#91A0A6", fontSize: 19, fontWeight: "800" },
  navIconActive: { color: PALETTE.green },
  navLabel: { color: "#87969D", fontSize: 10, fontWeight: "700" },
  navLabelActive: { color: PALETTE.green },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(17, 38, 51, 0.42)",
    justifyContent: "flex-end",
  },
  modalDock: { width: "100%" },
  modalCard: {
    backgroundColor: PALETTE.background,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 24,
  },
  modalHandle: {
    alignSelf: "center",
    width: 38,
    height: 4,
    borderRadius: 3,
    backgroundColor: "#CAD6D0",
    marginBottom: 17,
  },
  modalTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },
  modalEyebrow: {
    color: PALETTE.green,
    fontSize: 9,
    letterSpacing: 1.2,
    fontWeight: "900",
    marginBottom: 5,
  },
  modalTitle: { color: PALETTE.ink, fontSize: 24, fontWeight: "800" },
  closeButton: {
    width: 33,
    height: 33,
    backgroundColor: "#E8EFEB",
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  closeButtonText: { color: PALETTE.ink, fontSize: 23, lineHeight: 25 },
  inputLabel: {
    color: "#526873",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.1,
    marginBottom: 7,
    marginTop: 6,
  },
  textInput: {
    height: 45,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#DDE7E1",
    backgroundColor: PALETTE.white,
    paddingHorizontal: 12,
    color: PALETTE.ink,
    fontSize: 13,
    marginBottom: 10,
  },
  dayChoiceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 1,
  },
  everyDayButton: { color: PALETTE.green, fontSize: 10, fontWeight: "900" },
  modalDayGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 2,
  },
  modalDayButton: {
    width: 38,
    height: 35,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "#DDE7E1",
    backgroundColor: PALETTE.white,
    alignItems: "center",
    justifyContent: "center",
  },
  modalDayButtonActive: {
    backgroundColor: PALETTE.navy,
    borderColor: PALETTE.navy,
  },
  modalDayText: { color: PALETTE.muted, fontSize: 10, fontWeight: "800" },
  modalDayTextActive: { color: PALETTE.white },
  formMessage: { color: PALETTE.danger, fontSize: 11, marginTop: 10 },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 18 },
  cancelButton: {
    flex: 1,
    height: 45,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: "#E8EFEB",
  },
  cancelButtonText: { color: "#526873", fontSize: 13, fontWeight: "800" },
  saveButton: {
    flex: 1.4,
    height: 45,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: PALETTE.green,
  },
  saveButtonText: { color: PALETTE.white, fontSize: 13, fontWeight: "900" },
});
