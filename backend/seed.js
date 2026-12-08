const dotenv = require("dotenv");
dotenv.config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("./models/User");
const Category = require("./models/Category");
const Post = require("./models/Post");
const Comment = require("./models/Comment");
const Report = require("./models/Report");
const Resource = require("./models/Resource");
const { classifyPost, recommendExperts } = require("./utils/algorithms");

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

function getSeedCategories() {
  return [
    {
      name: "Menstrual Health",
      slug: "menstrual-health",
      description: "Period tracking, cramps, cycle regularity, PCOS, and menstrual hygiene.",
      keywords: [
        "period",
        "periods",
        "cramps",
        "menstrual",
        "cycle",
        "irregular periods",
        "pcos",
        "pcod",
        "pad",
        "tampon",
        "menstrual cup",
        "spotting",
        "pms",
        "flow"
      ]
    },
    {
      name: "Mental Wellness",
      slug: "mental-wellness",
      description: "Stress management, exam anxiety, sleep, self-esteem, and emotional balance.",
      keywords: [
        "anxiety",
        "stress",
        "exam pressure",
        "sleep",
        "insomnia",
        "self esteem",
        "peer pressure",
        "mood",
        "overwhelmed",
        "panic",
        "sadness",
        "burnout",
        "confident"
      ]
    },
    {
      name: "Nutrition & Body Image",
      slug: "nutrition-body-image",
      description: "Balanced nutrition, iron-rich foods, skin/acne care, and body confidence.",
      keywords: [
        "nutrition",
        "iron",
        "diet",
        "acne",
        "skin",
        "body image",
        "fitness",
        "eating habits",
        "meal",
        "anemia",
        "hydration",
        "weight",
        "snacks"
      ]
    },
    {
      name: "Adolescent Health",
      slug: "adolescent-health",
      description: "Puberty milestones, growth changes, hormones, fatigue, and preventive checkups.",
      keywords: [
        "puberty",
        "growth",
        "hormones",
        "fatigue",
        "preventive health",
        "checkups",
        "development",
        "teen",
        "dizzy",
        "tired",
        "doctor visit"
      ]
    },
    {
      name: "General Wellness",
      slug: "general-wellness",
      description: "Everyday healthy habits, school routines, rest, and general questions.",
      keywords: ["wellness", "routine", "habits", "self care"]
    }
  ];
}

function getSeedExpertsBlueprint() {
  return [
    {
      name: "Dr. Priya Sharma",
      username: "drpriya",
      email: "priya.sharma@hercircle.local",
      role: "expert",
      approvalStatus: "approved",
      specialty: "Menstrual Health",
      qualifications: "MBBS, MD (OB-GYN)",
      experience: "9 years clinical experience in adolescent gynecology",
      expertiseTags: ["pcos", "periods", "cramps", "irregular cycles", "puberty", "hygiene"],
      bio: "Adolescent gynecologist helping teens understand menstrual cycles, painful cramps, PCOS, and safe hygiene practices."
    },
    {
      name: "Dr. Meera Nair",
      username: "drmeera",
      email: "meera.nair@hercircle.local",
      role: "expert",
      approvalStatus: "approved",
      specialty: "Mental Wellness",
      qualifications: "MPhil, PhD (Clinical Psychology)",
      experience: "8 years supporting adolescent girls and students",
      expertiseTags: ["anxiety", "stress", "exam pressure", "sleep", "self esteem", "peer pressure", "mood"],
      bio: "Clinical psychologist specializing in teen stress, exam anxiety, sleep hygiene, and building healthy self-esteem."
    },
    {
      name: "Ms. Kavita Rao",
      username: "kavitarao",
      email: "kavita.rao@hercircle.local",
      role: "expert",
      approvalStatus: "approved",
      specialty: "Nutrition & Body Image",
      qualifications: "MSc Food & Nutrition, Registered Dietitian",
      experience: "7 years in adolescent nutrition counseling",
      expertiseTags: ["nutrition", "iron", "diet", "acne", "skin", "body image", "fitness", "eating habits"],
      bio: "Registered dietitian guiding young women on iron-rich balanced meals, skin health, and positive body image."
    },
    {
      name: "Dr. Sunita Deshmukh",
      username: "drsunita",
      email: "sunita.deshmukh@hercircle.local",
      role: "expert",
      approvalStatus: "approved",
      specialty: "Adolescent Health",
      qualifications: "MBBS, DCH (Adolescent Medicine)",
      experience: "11 years in teen preventive healthcare",
      expertiseTags: ["puberty", "growth", "hormones", "fatigue", "preventive health", "checkups"],
      bio: "Adolescent medicine specialist focused on puberty development, hormonal shifts, energy levels, and routine checkups."
    }
  ];
}

function getSeedPostsBlueprint() {
  return [
    {
      // #1 Latest (1h ago, 0 upvotes/comments)
      key: "post1",
      authorKey: "maya",
      title: "Tips for building a balanced morning study routine?",
      content:
        "I am trying to organize my mornings before school without skipping breakfast or rushing. What small daily habits help you stay energized all day?",
      hoursAgo: 1,
      upvoteKeys: [],
      needsExpertAttention: false,
      comments: []
    },
    {
      // #1 Trending (3h ago, high engagement: 5 upvotes + 3 comments)
      key: "post2",
      authorKey: "ananya",
      title: "Severe cramps and irregular periods during board exam months",
      content:
        "My cycle has been really unpredictable lately and the period cramps make it hard to focus on classes. Could stress affect cycle regularity or should I track symptoms for PCOS?",
      hoursAgo: 3,
      upvoteKeys: ["maya", "sara", "priya", "meera", "admin"],
      needsExpertAttention: true,
      comments: [
        {
          authorKey: "priya",
          isExpert: true,
          hoursAgo: 2,
          content:
            "Exam stress can temporarily shift hormones and delay your period, while ongoing irregular cycles with heavy cramps are worth tracking over 3 months. Warm compresses, gentle stretching, and hydration can ease mild cramps, and consulting a doctor helps rule out conditions like PCOS."
        },
        {
          authorKey: "sara",
          isExpert: false,
          hoursAgo: 1.5,
          content:
            "Keeping a simple symptom log on my phone helped me notice patterns before talking to a doctor!"
        },
        {
          authorKey: "maya",
          isExpert: false,
          hoursAgo: 1,
          content: "A warm heating pad and chamomile tea usually help me get through day one."
        }
      ]
    },
    {
      // Unanswered Attention Request #1
      key: "post3",
      authorKey: "sara",
      title: "Constant exam pressure and trouble falling asleep before midnight",
      content:
        "Even when I feel exhausted, my mind keeps racing about grades and peer pressure. My sleep schedule feels broken and I wake up anxious every morning.",
      hoursAgo: 8,
      upvoteKeys: ["maya", "ananya", "meera"],
      needsExpertAttention: true,
      comments: [
        {
          authorKey: "maya",
          isExpert: false,
          hoursAgo: 6,
          content:
            "Writing down tomorrow's top 3 tasks before bed stopped my brain from looping at 11 PM."
        }
      ]
    },
    {
      // Unanswered Attention Request #2
      key: "post4",
      authorKey: "maya",
      title: "Low iron and feeling dizzy during afternoon sports practice",
      content:
        "My coach suggested checking my eating habits because I get lightheaded during warmups. What iron-rich vegetarian snacks and nutrition tips actually help?",
      hoursAgo: 12,
      upvoteKeys: ["ananya", "sara"],
      needsExpertAttention: true,
      comments: [
        {
          authorKey: "ananya",
          isExpert: false,
          hoursAgo: 10,
          content: "Pairing spinach or lentils with vitamin C like lemon or orange helps absorption."
        }
      ]
    },
    {
      key: "post5",
      authorKey: "ananya",
      title: "Feeling tired all week even after 8 hours of rest — hormones or growth?",
      content:
        "I am 15 and have noticed sudden fatigue and growth spurts over the last few months. When is tiredness just normal puberty versus needing a preventive health checkup?",
      hoursAgo: 48,
      upvoteKeys: ["maya", "sara", "sunita"],
      needsExpertAttention: true,
      comments: [
        {
          authorKey: "sunita",
          isExpert: true,
          hoursAgo: 44,
          content:
            "During puberty, rapid physical growth and normal hormone shifts naturally increase energy needs. If fatigue persists for several weeks despite steady sleep and meals, a routine preventive health checkup can check iron, vitamin D, and thyroid levels."
        },
        {
          authorKey: "sara",
          isExpert: false,
          hoursAgo: 40,
          content: "Thank you for asking this—I experienced the exact same thing last semester."
        }
      ]
    },
    {
      key: "post6",
      authorKey: "sara",
      title: "How do I deal with negative body image comments in the locker room?",
      content:
        "Some classmates constantly compare weight and skin acne, and it makes me feel self-conscious about my eating habits and fitness. How do you protect your confidence?",
      hoursAgo: 72,
      upvoteKeys: ["maya", "ananya", "kavita", "meera"],
      needsExpertAttention: false,
      comments: [
        {
          authorKey: "kavita",
          isExpert: true,
          hoursAgo: 68,
          content:
            "Healthy bodies naturally grow at different paces during adolescence, and skin acne is strongly influenced by normal hormonal changes. Focus on nourishing meals and movement that makes you feel strong rather than comparison."
        },
        {
          authorKey: "ananya",
          isExpert: false,
          hoursAgo: 65,
          content: "Unfollowing comparison-heavy social accounts made a huge difference for me."
        }
      ]
    },
    {
      key: "post7",
      authorKey: "maya",
      title: "First time switching from pads to a menstrual cup—hygiene tips?",
      content:
        "I want to try a safer, eco-friendly option for school days. How often should I wash it and what hygiene practices prevent irritation during periods?",
      hoursAgo: 144,
      upvoteKeys: ["ananya", "sara", "priya"],
      needsExpertAttention: false,
      comments: [
        {
          authorKey: "priya",
          isExpert: true,
          hoursAgo: 138,
          content:
            "Always wash your hands thoroughly, empty and rinse the cup with clean water every 6–8 hours (never over 12 hours), and sterilize it by boiling before and after each cycle. Choose a teen/small size and stop if you feel discomfort."
        }
      ]
    },
    {
      key: "post8",
      authorKey: "ananya",
      title: "Panic before class presentations and low self esteem",
      content:
        "My hands shake whenever I have to speak in front of class and I keep worrying everyone is judging me. Are there practical calming techniques I can use?",
      hoursAgo: 240,
      upvoteKeys: ["maya", "sara", "meera"],
      needsExpertAttention: false,
      comments: [
        {
          authorKey: "meera",
          isExpert: true,
          hoursAgo: 230,
          content:
            "Try slow box breathing (4 seconds in, 4 hold, 4 out) right before your turn to calm your nervous system. Remember that classmates are usually focused on their own turns—practicing your opening two sentences aloud builds steady self-esteem."
        },
        {
          authorKey: "maya",
          isExpert: false,
          hoursAgo: 225,
          content: "Holding a smooth pen or index card keeps my hands from shaking."
        }
      ]
    },
    {
      key: "post9",
      authorKey: "sara",
      title: "Is mild spotting mid-cycle normal during puberty?",
      content:
        "I got my first period about a year ago and noticed light spotting halfway through this month without pain. Should I track my cycle before seeing a doctor?",
      hoursAgo: 336,
      upvoteKeys: ["maya", "priya"],
      needsExpertAttention: false,
      comments: [
        {
          authorKey: "priya",
          isExpert: true,
          hoursAgo: 320,
          content:
            "In the first 1–2 years after menarche, mild hormonal fluctuations can occasionally cause light mid-cycle spotting. Keep a simple calendar of dates and flow, and consult a healthcare provider if bleeding becomes heavy, painful, or frequent."
        }
      ]
    },
    {
      // #1 Most Upvoted (18d ago = 432h, 8 upvotes)
      key: "post10",
      authorKey: "maya",
      title: "How to talk to parents about wanting a teen preventive health checkup",
      content:
        "I have had mild fatigue and irregular sleep during puberty growth and want to ask for a routine doctor checkup, but I feel awkward bringing it up at home. Any advice?",
      hoursAgo: 432,
      upvoteKeys: ["ananya", "sara", "priya", "meera", "kavita", "sunita", "admin", "maya"],
      needsExpertAttention: false,
      comments: [
        {
          authorKey: "sunita",
          isExpert: true,
          hoursAgo: 420,
          content:
            "Framing it simply as wanting an annual wellness checkup to support your school energy and growth makes the conversation comfortable. You can write down 2–3 questions beforehand so you feel prepared during the visit."
        },
        {
          authorKey: "ananya",
          isExpert: false,
          hoursAgo: 410,
          content: "Writing a quick note or asking while taking a walk together worked great for me!"
        }
      ]
    }
  ];
}

function getSeedResourcesBlueprint() {
  return [
    {
      title: "Understanding Your Menstrual Cycle: Phases & What Is Normal",
      summary:
        "A clear, reassuring guide to the four phases of the menstrual cycle, typical cycle lengths in adolescence, and when to track symptoms.",
      content:
        "During the teenage years, your menstrual cycle is still learning its natural rhythm. Cycles commonly range between 21 and 45 days in the first couple of years after your first period.\n\n1. Menstrual Phase: Shedding of the uterine lining (typically 3–7 days). Rest, hydration, and warm compresses can ease mild cramping.\n2. Follicular Phase: Estrogen gradually rises, often bringing higher focus and energy.\n3. Ovulation: Mid-cycle release of an egg; light clear discharge is normal.\n4. Luteal Phase: Progesterone rises; mild bloating or mood changes before your period are common.\n\nWhen to seek medical care: If you soak through a pad every hour, experience severe pain that misses school, or go more than 90 days without a period, speak with a trusted healthcare professional.",
      category: "Menstrual Health",
      type: "article",
      readTime: "4 min read",
      link: ""
    },
    {
      title: "Managing Exam Stress & Sleep Without Burnout",
      summary:
        "Practical, evidence-informed calming routines for students dealing with academic pressure, racing thoughts, and late-night fatigue.",
      content:
        "Academic pressure can trigger a constant stress response, making it hard to unwind at night even when you feel exhausted.\n\n• The 20-Minute Brain Dump: Write down tomorrow's tasks before getting into bed so your mind doesn't try to hold everything overnight.\n• 4-4-4-4 Box Breathing: Inhale for 4 seconds, hold for 4, exhale for 4, and pause for 4 before tests or presentations.\n• Screen Wind-Down: Dim screens 45 minutes before sleep to let natural melatonin rise.\n\nRemember: grades reflect a single test, not your worth as a person. Talk to a trusted counselor, parent, or teacher if anxiety feels overwhelming.",
      category: "Mental Wellness",
      type: "guide",
      readTime: "5 min read",
      link: ""
    },
    {
      title: "Iron-Rich Foods & Everyday Nutrition for Growing Teens",
      summary:
        "Why iron matters during menstruation and growth spurts, plus easy student-friendly vegetarian and non-vegetarian meal combinations.",
      content:
        "Adolescent girls need extra iron to support growth spurts and replace iron lost during monthly periods. Low iron stores can lead to tiredness, dizziness, and difficulty concentrating in class.\n\nSmart Iron Pairings:\n• Pair plant-based iron (lentils, chickpeas, spinach, fortified oats) with Vitamin C (lemon juice, bell peppers, oranges) to boost absorption.\n• Avoid drinking tea or coffee right alongside iron-rich meals, as tannins reduce absorption.\n• Keep balanced snacks handy: roasted chickpeas, pumpkin seeds, dates, or yogurt with fruit.\n\nAlways consult a doctor before taking iron supplements so dosing matches your bloodwork.",
      category: "Nutrition & Body Image",
      type: "article",
      readTime: "4 min read",
      link: ""
    },
    {
      title: "Puberty Changes & Caring for Your Skin Confidently",
      summary:
        "Understanding normal hormonal acne, body diversity during growth spurts, and gentle skincare habits without harsh trends.",
      content:
        "Puberty brings natural hormone shifts that affect height, body shape, hair growth, and oil glands. Breakouts and uneven growth spurts are completely normal and temporary.\n\nGentle Daily Care:\n• Wash your face twice daily with a mild, fragrance-free cleanser—scrubbing harshly worsens irritation.\n• Avoid popping pimples, which can leave marks.\n• Use a non-comedogenic moisturizer and daily sunscreen.\n\nAbove all, remember that healthy bodies come in many shapes. Social media filters rarely reflect real skin or real growth.",
      category: "Adolescent Health",
      type: "guide",
      readTime: "3 min read",
      link: ""
    },
    {
      title: "Menstrual Hygiene Essentials for School Days",
      summary:
        "Step-by-step checklist for changing pads, choosing breathable fabrics, and preventing irritation or infections.",
      content:
        "Good menstrual hygiene keeps you comfortable and confident through long school days.\n\n• Change pads every 4–6 hours (or sooner on heavy days) to prevent odor and skin irritation.\n• Pack a small discreet pouch with spare pads, clean underwear, and unscented wipes.\n• Wash gently with plain warm water—avoid scented soaps or vaginal washes, which disrupt natural pH.\n• Choose breathable cotton underwear whenever possible.",
      category: "Menstrual Health",
      type: "guide",
      readTime: "3 min read",
      link: ""
    },
    {
      title: "Building a Healthy Relationship with Body Image & Media",
      summary:
        "A short educational video overview on spotting edited beauty standards and practicing body-respect habits.",
      content:
        "Media feeds often highlight narrow, heavily edited snapshots. Shifting focus toward what your body allows you to do—think, play sports, dance, laugh, and heal—builds lasting confidence.\n\nTry curating your feed to follow diverse athletes, educators, and artists, and notice how your mood improves within a week.",
      category: "Nutrition & Body Image",
      type: "video",
      readTime: "6 min watch",
      link: "https://www.who.int/health-topics/adolescent-health"
    }
  ];
}

async function seed() {
  if (!process.env.MONGODB_URI) {
    console.error("ERROR: MONGODB_URI is not set in backend/.env");
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB for HerCircle seeding...");

    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Post.deleteMany({}),
      Comment.deleteMany({}),
      Report.deleteMany({}),
      Resource.deleteMany({})
    ]);
    console.log("Cleared existing collections.");

    const salt = await bcrypt.genSalt(10);
    const [adminHash, memberHash, expertHash] = await Promise.all([
      bcrypt.hash("Admin@123", salt),
      bcrypt.hash("Member@123", salt),
      bcrypt.hash("Expert@123", salt)
    ]);

    // 1. Seed Admin
    const admin = await User.create({
      name: "HerCircle Admin",
      username: "admin",
      email: "admin@hercircle.local",
      password: adminHash,
      role: "admin",
      approvalStatus: "approved",
      isSuspended: false,
      bio: "Platform safety and verification administrator."
    });

    // 2. Seed Members
    const [maya, ananya, sara] = await User.create([
      {
        name: "Maya Kapoor",
        username: "maya",
        email: "maya@hercircle.local",
        password: memberHash,
        role: "user",
        approvalStatus: "approved",
        bio: "High school student passionate about wellness."
      },
      {
        name: "Ananya Sen",
        username: "ananya",
        email: "ananya@hercircle.local",
        password: memberHash,
        role: "user",
        approvalStatus: "approved"
      },
      {
        name: "Sara Patel",
        username: "sara",
        email: "sara@hercircle.local",
        password: memberHash,
        role: "user",
        approvalStatus: "approved"
      }
    ]);

    // 3. Seed 4 Approved Experts + 1 Pending Expert
    const expertsData = getSeedExpertsBlueprint().map((exp) => ({
      ...exp,
      password: expertHash,
      approvedAt: new Date(),
      approvedBy: admin._id
    }));
    const [priya, meera, kavita, sunita] = await User.create(expertsData);

    await User.create({
      name: "Dr. Ritu Verma",
      username: "drritu",
      email: "pending.expert@hercircle.local",
      password: expertHash,
      role: "expert",
      approvalStatus: "pending",
      specialty: "Menstrual Health",
      qualifications: "MBBS, DGO",
      experience: "5 years women's clinic practice",
      expertiseTags: ["periods", "cramps", "hygiene", "pcos"],
      bio: "Women's health physician dedicated to empowering teenage girls with accurate reproductive health education."
    });

    const userMap = {
      admin,
      maya,
      ananya,
      sara,
      priya,
      meera,
      kavita,
      sunita
    };
    const approvedExperts = [priya, meera, kavita, sunita];

    // 4. Seed 5 Categories
    const categories = await Category.create(getSeedCategories());

    // 5. Seed 10 Posts + Comments using local Algorithms 1 & 2
    const postsBlueprint = getSeedPostsBlueprint();
    const createdPosts = [];
    const createdComments = [];

    for (const bp of postsBlueprint) {
      const classification = classifyPost(bp.title, bp.content, categories);
      const recommended = recommendExperts(
        {
          title: bp.title,
          content: bp.content,
          category: classification.category
        },
        approvedExperts,
        3
      );

      const createdAt = hoursAgo(bp.hoursAgo);
      const upvoteIds = bp.upvoteKeys.map((k) => userMap[k]._id);

      const post = await Post.create({
        authorId: userMap[bp.authorKey]._id,
        title: bp.title,
        content: bp.content,
        category: classification.category,
        categorySlug: classification.categorySlug,
        upvotes: upvoteIds,
        upvoteCount: upvoteIds.length,
        commentCount: bp.comments.length,
        hasExpertReply: bp.comments.some((c) => c.isExpert),
        needsExpertAttention: bp.needsExpertAttention,
        attentionRequestedAt: bp.needsExpertAttention ? createdAt : null,
        recommendedExperts: recommended,
        createdAt,
        updatedAt: createdAt
      });

      createdPosts.push(post);

      for (const c of bp.comments) {
        const commentAuthor = userMap[c.authorKey];
        const commentDate = hoursAgo(c.hoursAgo);
        const comment = await Comment.create({
          postId: post._id,
          authorId: commentAuthor._id,
          authorRole: commentAuthor.role,
          content: c.content,
          isExpertComment: c.isExpert,
          expertName: c.isExpert ? commentAuthor.name : "",
          expertSpecialty: c.isExpert ? commentAuthor.specialty : "",
          createdAt: commentDate,
          updatedAt: commentDate
        });
        createdComments.push(comment);
      }
    }

    // 6. Seed 2 Open Reports (1 post report, 1 comment report)
    await Report.create([
      {
        targetType: "post",
        targetId: createdPosts[0]._id,
        reportedBy: sara._id,
        reason: "Off-topic or general school advice",
        details: "Please double-check if study tips belong under General Wellness.",
        status: "open"
      },
      {
        targetType: "comment",
        targetId: createdComments[2]._id,
        reportedBy: ananya._id,
        reason: "Needs moderator review",
        details: "Checking herbal tea advice accuracy for adolescents.",
        status: "open"
      }
    ]);

    // 7. Seed 6 Health Education Library Resources
    const resources = await Resource.create(
      getSeedResourcesBlueprint().map((r) => ({
        ...r,
        createdBy: admin._id
      }))
    );

    console.log("\n=== HerCircle Seed Complete ===");
    console.table({
      Users_Members: 3,
      Experts_Approved: 4,
      Experts_Pending: 1,
      Admins: 1,
      Categories: categories.length,
      Posts: createdPosts.length,
      Comments: createdComments.length,
      Open_Reports: 2,
      Health_Resources: resources.length
    });

    console.log("Demo Login Credentials:");
    console.table([
      { Role: "Admin", Email: "admin@hercircle.local", Password: "Admin@123", Status: "approved" },
      { Role: "Member", Email: "maya@hercircle.local", Password: "Member@123", Status: "approved" },
      { Role: "Member", Email: "ananya@hercircle.local", Password: "Member@123", Status: "approved" },
      { Role: "Member", Email: "sara@hercircle.local", Password: "Member@123", Status: "approved" },
      { Role: "Expert (Menstrual)", Email: "priya.sharma@hercircle.local", Password: "Expert@123", Status: "approved" },
      { Role: "Expert (Mental)", Email: "meera.nair@hercircle.local", Password: "Expert@123", Status: "approved" },
      { Role: "Expert (Nutrition)", Email: "kavita.rao@hercircle.local", Password: "Expert@123", Status: "approved" },
      { Role: "Expert (Adolescent)", Email: "sunita.deshmukh@hercircle.local", Password: "Expert@123", Status: "approved" },
      { Role: "Expert (Pending)", Email: "pending.expert@hercircle.local", Password: "Expert@123", Status: "pending" }
    ]);

    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error("SEED ERROR:", err);
    await mongoose.connection.close().catch(() => {});
    process.exit(1);
  }
}

if (require.main === module) {
  seed();
}

module.exports = {
  getSeedCategories,
  getSeedExpertsBlueprint,
  getSeedPostsBlueprint,
  getSeedResourcesBlueprint,
  seed
};
