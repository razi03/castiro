import { motion } from "framer-motion";

/**
 * "Meet the Team" section — fully animated & responsive.
 *
 * – Uses a framer‑motion container/item pattern for staggered entrance.
 * – Three team‑member cards (placeholder + Artur).
 * – Abstract blob graphic in the top‑left corner (matches visual in screenshot).
 */
export const OurTeam = () => {
  // Animation variants
  const container = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: 0.2, // 0.2‑second delay between children
      },
    },
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
  };

  // Data for each team member (can be replaced dynamically later)
  // Team details removed from the public copy.
  const team: { name: string; role: string; desc: string; image: string }[] = [];
  if (team.length === 0) return null;

  return (
    <div className="relative w-full bg-[#F5F5FA] py-16 sm:py-20 md:py-24 px-4 sm:px-6 md:px-8 overflow-visible z-40">
      <motion.div
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.2 }}
        className="mx-auto max-w-[100%]"
      >
        {/* Heading */}
        <motion.h1
          variants={item}
          className="text-[28px] sm:text-[36px] md:text-[44px] lg:text-[48px] leading-[120%] font-bold text-center font-roboto mb-12 sm:mb-16 text-black"
        >
          Meet the Team
        </motion.h1>

        {/* Team grid */}
        <div className="flex flex-wrap justify-center items-start w-full gap-10 sm:gap-12 md:gap-10">
          {team.map((member, i) => (
            <motion.div
              key={i}
              variants={item}
              className={`
        flex flex-col items-center text-center
        px-4 sm:px-6 md:px-8
        w-full sm:w-[80%] md:w-[45%] lg:w-[30%] xl:w-[25%]
        transition-all duration-300
      `}
            >
              {/* Avatar */}
              <div className="mb-6  w-32 h-32 sm:w-40 sm:h-40 md:w-48 md:h-48 lg:w-56 lg:h-56 rounded-full overflow-hidden ">
                <img
                  loading="lazy"
                  src={member.image}
                  className="object-contain w-full h-full aspect-square"
                />
              </div>

              {/* Name, Role, Description */}
              <h3 className="text-lg sm:text-xl md:text-2xl font-bold font-roboto mb-2 text-black">
                {member.name}
              </h3>
              <p className="text-sm sm:text-base md:text-lg italic font-semibold mb-4 text-black/80">
                {member.role}
              </p>
              <p
                className="
          text-sm sm:text-base md:text-lg leading-relaxed text-black/80
          max-w-[350px] sm:max-w-[450px] md:max-w-[550px] lg:max-w-[600px]
        "
              >
                {member.desc}
              </p>
            </motion.div>
          ))}
        </div>

      </motion.div>
    </div>
  );
};
