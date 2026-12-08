import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { db } from '../config/db.ts';

function daysAgoIso(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
}

export async function seedDatabaseIfEmpty(): Promise<void> {
  const existingUsers = await db.users.count();
  const existingLost = await db.lostItems.count();
  const existingFound = await db.foundItems.count();

  if (existingUsers > 0 && (existingLost > 0 || existingFound > 0)) {
    return;
  }

  // Create sample non-privileged student profiles with unique random non-guessable hashes
  // Note: Students can register freely or use the one-click Demo Student Workspace button.
  // Admin access is never seeded with hardcoded credentials; it uses ADMIN_PASSCODE or first-run Admin Claim.
  let maya = await db.users.findOne(
    (u) => u.email === 'maya.lin@campus.edu',
    { email: 'maya.lin@campus.edu' }
  );
  if (!maya) {
    const hash1 = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
    maya = await db.users.create({
      _id: '000000000000000000000001',
      fullName: 'Maya Lin',
      studentId: 'STU-2026-1042',
      email: 'maya.lin@campus.edu',
      department: 'Computer Science',
      yearOfStudy: '3rd Year',
      phone: '+1 (555) 234-8910',
      passwordHash: hash1,
      role: 'student',
      isActive: true,
    });
  }

  let marcus = await db.users.findOne(
    (u) => u.email === 'marcus.vance@campus.edu',
    { email: 'marcus.vance@campus.edu' }
  );
  if (!marcus) {
    const hash2 = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
    marcus = await db.users.create({
      _id: '000000000000000000000002',
      fullName: 'Marcus Vance',
      studentId: 'STU-2026-2189',
      email: 'marcus.vance@campus.edu',
      department: 'Mechanical Engineering',
      yearOfStudy: '4th Year',
      phone: '+1 (555) 391-4420',
      passwordHash: hash2,
      role: 'student',
      isActive: true,
    });
  }

  let priya = await db.users.findOne(
    (u) => u.email === 'priya.nair@campus.edu',
    { email: 'priya.nair@campus.edu' }
  );
  if (!priya) {
    const hash3 = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
    priya = await db.users.create({
      _id: '000000000000000000000003',
      fullName: 'Priya Nair',
      studentId: 'STU-2026-3074',
      email: 'priya.nair@campus.edu',
      department: 'Applied Physics',
      yearOfStudy: '2nd Year',
      phone: '+1 (555) 602-7741',
      passwordHash: hash3,
      role: 'student',
      isActive: true,
    });
  }

  if (existingLost === 0 && existingFound === 0) {
    const lostLaptop = await db.lostItems.create({
      itemName: 'Silver MacBook Pro 14-inch Laptop',
      category: 'Electronics',
      description:
        'Silver aluminum 14-inch laptop with a faded robotics club decal on the bottom corner. Left on a second-floor oak study table near the north windows.',
      lastSeenLocation: 'Main Library',
      dateLost: daysAgoIso(2),
      approximateTime: '14:30',
      imageUrl: '/src/assets/images/item_laptop_silver_1796704295705.jpg',
      contactInfo: 'maya.lin@campus.edu',
      status: 'Matched',
      reportedBy: maya._id,
      reporterName: maya.fullName,
    });

    const lostHeadphones = await db.lostItems.create({
      itemName: 'Matte Black Wireless Headphones',
      category: 'Electronics',
      description:
        'Over-ear matte black noise-canceling headphones with a navy zippered hard carrying case and coiled USB-C audio cable inside.',
      lastSeenLocation: 'Science & Engineering Hall',
      dateLost: daysAgoIso(3),
      approximateTime: '17:15',
      imageUrl: '/src/assets/images/item_headphones_slate_1796704296485.jpg',
      contactInfo: 'maya.lin@campus.edu',
      status: 'Active',
      reportedBy: maya._id,
      reporterName: maya.fullName,
    });

    const lostWallet = await db.lostItems.create({
      itemName: 'Cognac Leather Bifold Wallet & Brass Keys',
      category: 'Wallets',
      description:
        'Brown leather bifold wallet paired with a leather fob keyring holding two brass residence hall keys. Dropped near the main courtyard benches.',
      lastSeenLocation: 'Student Union Commons',
      dateLost: daysAgoIso(4),
      approximateTime: '12:45',
      imageUrl: '/src/assets/images/item_wallet_keys_1796704297558.jpg',
      contactInfo: 'marcus.vance@campus.edu',
      status: 'Matched',
      reportedBy: marcus._id,
      reporterName: marcus.fullName,
    });

    const lostTextbook = await db.lostItems.create({
      itemName: 'Advanced Physics Textbook & Spiral Notebook',
      category: 'Books and Notes',
      description:
        'Blue hardcover Advanced Physics 3rd Edition textbook by M. R. Davis with an Astronomy lecture spiral notebook and silver metal pen.',
      lastSeenLocation: 'Science & Engineering Hall',
      dateLost: daysAgoIso(5),
      approximateTime: '11:00',
      imageUrl: '/src/assets/images/item_textbook_notes_1796704299274.jpg',
      contactInfo: 'priya.nair@campus.edu',
      status: 'Active',
      reportedBy: priya._id,
      reporterName: priya.fullName,
    });

    const lostBackpack = await db.lostItems.create({
      itemName: 'Navy Commuter Backpack & Steel Bottle',
      category: 'Bags',
      description:
        'Navy blue canvas commuter backpack with tan leather pull tabs and a matte charcoal stainless steel insulated water bottle in the side pocket.',
      lastSeenLocation: 'Humanities Quad',
      dateLost: daysAgoIso(7),
      approximateTime: '16:10',
      imageUrl: '/src/assets/images/item_backpack_navy_1796704297996.jpg',
      contactInfo: 'maya.lin@campus.edu',
      status: 'Recovered',
      reportedBy: maya._id,
      reporterName: maya.fullName,
    });

    await db.lostItems.create({
      itemName: 'Student Campus ID Card - Engineering',
      category: 'ID Cards',
      description:
        'University student identification card inside a clear rigid badge sleeve with a cobalt blue lanyard.',
      lastSeenLocation: 'North Dining Hall',
      dateLost: daysAgoIso(1),
      approximateTime: '13:20',
      imageUrl: '',
      contactInfo: 'marcus.vance@campus.edu',
      status: 'Active',
      reportedBy: marcus._id,
      reporterName: marcus.fullName,
    });

    const foundLaptop = await db.foundItems.create({
      itemName: 'Silver Aluminum Laptop 14-inch',
      category: 'Electronics',
      description:
        'Found a silver 14-inch aluminum laptop left unattended on an oak reading desk on the 2nd floor of the Main Library. Turned in to the circulation desk.',
      foundLocation: 'Main Library',
      dateFound: daysAgoIso(2),
      foundTime: '15:10',
      imageUrl: '/src/assets/images/item_laptop_silver_1796704295705.jpg',
      additionalInfo: 'Held securely at Main Library Security Desk #2. Serial check required.',
      status: 'Matched',
      reportedBy: marcus._id,
      reporterName: marcus.fullName,
    });

    await db.foundItems.create({
      itemName: 'Black Over-Ear Headphones with Navy Case',
      category: 'Electronics',
      description:
        'Matte black wireless headphones with a navy zippered travel case and coiled cable found on a study table near Room 304.',
      foundLocation: 'Science & Engineering Hall',
      dateFound: daysAgoIso(2),
      foundTime: '18:00',
      imageUrl: '/src/assets/images/item_headphones_slate_1796704296485.jpg',
      additionalInfo: 'Stored in the Engineering Dean front office cabinet.',
      status: 'Active',
      reportedBy: priya._id,
      reporterName: priya.fullName,
    });

    const foundWallet = await db.foundItems.create({
      itemName: 'Brown Leather Wallet and Two Brass Keys',
      category: 'Wallets',
      description:
        'Cognac brown leather bifold wallet together with a matching leather keyring and two brass keys discovered outside Student Union Commons.',
      foundLocation: 'Student Union Commons',
      dateFound: daysAgoIso(4),
      foundTime: '13:30',
      imageUrl: '/src/assets/images/item_wallet_keys_1796704297558.jpg',
      additionalInfo: 'ID inside wallet matches engineering student; held at Union Info Desk.',
      status: 'Matched',
      reportedBy: maya._id,
      reporterName: maya.fullName,
    });

    await db.foundItems.create({
      itemName: 'Blue Physics Hardcover Book & Spiral Notes',
      category: 'Books and Notes',
      description:
        'Hardcover Advanced Physics textbook with spiral lecture notes labeled Astronomy Spring and a stainless pen left in the Innovation Lab.',
      foundLocation: 'Innovation Lab',
      dateFound: daysAgoIso(4),
      foundTime: '14:20',
      imageUrl: '/src/assets/images/item_textbook_notes_1796704299274.jpg',
      additionalInfo: 'Left on workbench B. Available for pickup at Lab Coordinator counter.',
      status: 'Active',
      reportedBy: marcus._id,
      reporterName: marcus.fullName,
    });

    const foundBackpack = await db.foundItems.create({
      itemName: 'Navy Canvas Backpack & Metal Water Bottle',
      category: 'Bags',
      description:
        'Navy commuter backpack with leather accents and dark steel bottle found on a wooden hallway bench in the Arts & Sciences corridor.',
      foundLocation: 'Humanities Quad',
      dateFound: daysAgoIso(6),
      foundTime: '09:15',
      imageUrl: '/src/assets/images/item_backpack_navy_1796704297996.jpg',
      additionalInfo: 'Verified and returned to owner.',
      status: 'Recovered',
      reportedBy: priya._id,
      reporterName: priya.fullName,
    });

    await db.foundItems.create({
      itemName: 'Engineering Student ID & Blue Lanyard',
      category: 'ID Cards',
      description:
        'Campus ID card inside clear holder with blue lanyard found near the North Dining Hall tray return.',
      foundLocation: 'North Dining Hall',
      dateFound: daysAgoIso(1),
      foundTime: '14:00',
      imageUrl: '',
      additionalInfo: 'Dropped off at North Dining cashier office.',
      status: 'Active',
      reportedBy: priya._id,
      reporterName: priya.fullName,
    });

    await db.foundItems.create({
      itemName: 'Charcoal Fleece Zip Jacket (Size M)',
      category: 'Clothing',
      description:
        'Medium charcoal gray fleece jacket left on the bleachers at the Recreation Center indoor track.',
      foundLocation: 'Recreation Center',
      dateFound: daysAgoIso(8),
      foundTime: '19:40',
      imageUrl: '',
      additionalInfo: 'Hanging in Recreation Center Lost & Found bin.',
      status: 'Pending Review',
      reportedBy: marcus._id,
      reporterName: marcus.fullName,
    });

    await db.recoveryRequests.create({
      foundItemId: foundLaptop._id,
      lostItemId: lostLaptop._id,
      claimantId: maya._id,
      proofOfOwnership:
        'Serial number ends in K94Q2, robotics club sticker on bottom left lid, login screen displays Maya Lin.',
      additionalDetails: 'Can present student ID card at Main Library desk anytime after 2 PM.',
      status: 'Under Review',
      adminNotes: 'Awaiting serial check at library desk.',
    });

    await db.recoveryRequests.create({
      foundItemId: foundBackpack._id,
      lostItemId: lostBackpack._id,
      claimantId: maya._id,
      proofOfOwnership:
        'Inside front pocket contains a blue Moleskine notebook with CS-301 algorithm sketches.',
      additionalDetails: 'Collected in person with photo ID.',
      status: 'Recovered',
      adminNotes: 'ID verified and handed over at Humanities office.',
    });

    await db.recoveryRequests.create({
      foundItemId: foundWallet._id,
      lostItemId: lostWallet._id,
      claimantId: marcus._id,
      proofOfOwnership:
        'Contains driver license for Marcus Vance and West Residence Hall room key #412.',
      additionalDetails: 'Ready to pick up today.',
      status: 'Approved',
      adminNotes: 'Approved for pickup at Student Union Info Desk.',
    });

    await db.notifications.create({
      userId: maya._id,
      type: 'match_found',
      title: 'Potential match found for your lost headphones',
      message:
        'A found item "Black Over-Ear Headphones with Navy Case" at Science & Engineering Hall scored a high similarity match.',
      relatedItemId: lostHeadphones._id,
      relatedItemType: 'lost',
      isRead: false,
    });

    await db.notifications.create({
      userId: maya._id,
      type: 'recovery_updated',
      title: 'Recovery request moved to Under Review',
      message:
        'Your recovery claim for "Silver Aluminum Laptop 14-inch" is currently under review by campus staff.',
      relatedItemId: foundLaptop._id,
      relatedItemType: 'found',
      isRead: false,
    });

    await db.notifications.create({
      userId: maya._id,
      type: 'item_status_changed',
      title: 'Backpack marked as Recovered',
      message:
        'Your recovery request for "Navy Canvas Backpack & Metal Water Bottle" has been completed.',
      relatedItemId: foundBackpack._id,
      relatedItemType: 'found',
      isRead: true,
    });
  }
}
