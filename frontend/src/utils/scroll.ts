/**
 * Smoothly scrolls to an element by ID, taking navbar height into account.
 */
export const scrollToSection = (sectionId: string): void => {
  const cleanId = sectionId.replace(/^#/, '');
  if (!cleanId) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  const element = document.getElementById(cleanId);
  if (element) {
    const navOffset = 80; // height of sticky header
    const elementPosition = element.getBoundingClientRect().top;
    const offsetPosition = elementPosition + window.pageYOffset - navOffset;

    window.scrollTo({
      top: offsetPosition,
      behavior: 'smooth',
    });
  }
};
