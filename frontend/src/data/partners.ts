import euroUkBadge from '../assets/partners/accreditation/accreditation-euro-uk.png';
import iso9001Badge from '../assets/partners/accreditation/accreditation-iso-9001.png';
import intlStandardsBadge from '../assets/partners/accreditation/accreditation-international-standards.png';

import onePointOneLogo from '../assets/partners/companies/one-point-one-solutions.webp';
import flipkartLogo from '../assets/partners/companies/flipkart.svg';
import teleperformanceLogo from '../assets/partners/companies/teleperformance.svg';
import iEnergizersLogo from '../assets/partners/companies/i-energizers.png';
import brainInsightLogo from '../assets/partners/companies/brain-insight.svg';
import tasaLogo from '../assets/partners/companies/tasa.svg';
import hayagreevaLogo from '../assets/partners/companies/hayagreeva-tech-solutions.png';
import brightServiceLogo from '../assets/partners/companies/bright-service-solutions.svg';
import startekLogo from '../assets/partners/companies/startek.webp';
import hyundaiLogo from '../assets/partners/companies/hyundai-motors.svg';
import vgmLogo from '../assets/partners/companies/vgm-consultants.png';
import cveWdLogo from '../assets/partners/companies/cve-wd.svg';
import adityaBirlaLogo from '../assets/partners/companies/aditya-birla.jpg';
import powerSwitchgearLogo from '../assets/partners/companies/power-switchgear-limited.jpg';
import yazakiLogo from '../assets/partners/companies/yazaki-india-limited.svg';
import mrfLogo from '../assets/partners/companies/mrf-tyres.png';
import hfclLogo from '../assets/partners/companies/hfcl.png';
import simsonAgroLogo from '../assets/partners/companies/simson-agro-care.svg';
import vinsysLogo from '../assets/partners/companies/vinsys.svg';
import delphiLogo from '../assets/partners/companies/delphi.svg';

import tagoreLogo from '../assets/partners/colleges/tagore-college-of-arts-and-science.jpg';
import alphaArtsLogo from '../assets/partners/colleges/alpha-arts-and-science-college.svg';
import vistasVelsLogo from '../assets/partners/colleges/vistas-vels.png';
import lakshmiBangaruLogo from '../assets/partners/colleges/lakshmi-bangaru-arts-and-science-college.png';
import mohamedSathakChennaiLogo from '../assets/partners/colleges/mohamed-sathak-college-chennai.png';
import stJosephsLogo from '../assets/partners/colleges/st-josephs-college-of-engineering.png';
import grtInstituteLogo from '../assets/partners/colleges/grt-institute-of-engineering.png';
import mahendraLogo from '../assets/partners/colleges/mahendra-engineering-college.png';
import saveethaLogo from '../assets/partners/colleges/saveetha-university.png';
import shreenivasaLogo from '../assets/partners/colleges/shreenivasa-engineering-college.png';
import sathyabamaLogo from '../assets/partners/colleges/sathyabama-university.png';
import tnauLogo from '../assets/partners/colleges/tnau-madurai.jpg';
import annaUnivLogo from '../assets/partners/colleges/anna-university.png';
import kmgCollegeLogo from '../assets/partners/colleges/kmg-college.png';
import princeEngineeringLogo from '../assets/partners/colleges/prince-engineering-college.png';
import uceNagercoilLogo from '../assets/partners/colleges/uce-nagercoil.svg';
import dhanalakshmiSrinivasanLogo from '../assets/partners/colleges/dhanalakshmi-srinivasan-college.png';
import gecDharmapuriLogo from '../assets/partners/colleges/government-engineering-college-dharmapuri.png';
import varuvanVadivelanLogo from '../assets/partners/colleges/varuvan-vadivelan-college.png';
import sitTrichyLogo from '../assets/partners/colleges/sit-trichy.png';
import mohamedSathakRamnadLogo from '../assets/partners/colleges/mohamed-sathak-college-ramanathapuram.png';
import danishAhmedLogo from '../assets/partners/colleges/danish-ahmed-college.png';
import mamEngineeringLogo from '../assets/partners/colleges/mam-engineering-college.webp';
import mailamLogo from '../assets/partners/colleges/mailam-engineering-college.png';
import mgrUniversityLogo from '../assets/partners/colleges/mgr-university.png';
import psvCollegeLogo from '../assets/partners/colleges/psv-college.png';
import nandhaLogo from '../assets/partners/colleges/nandha-engineering-college.png';
import ckCollegeLogo from '../assets/partners/colleges/ck-college.png';
import avsGroupLogo from '../assets/partners/colleges/avs-group.png';
import uecTirunelveliLogo from '../assets/partners/colleges/university-engineering-college-tirunelveli.png';
import kaveryEngineeringLogo from '../assets/partners/colleges/the-kavery-engineering-college.png';
import annaiMathammalLogo from '../assets/partners/colleges/annai-mathammal-college.png';
import svcetLogo from '../assets/partners/colleges/svcet.png';

export interface PartnerItem {
  name: string;
  initials: string;
  logo?: string;
  location?: string;
}

export interface AccreditationItem {
  name: string;
  badge: string;
  alt: string;
}

export const accreditations: AccreditationItem[] = [
  {
    name: 'Euro UK Accreditation Licensing Services',
    badge: euroUkBadge,
    alt: 'Euro UK Accreditation Licensing Services',
  },
  {
    name: 'ISO 9001 Certified',
    badge: iso9001Badge,
    alt: 'ISO 9001 Certified',
  },
  {
    name: 'International Standards Certification',
    badge: intlStandardsBadge,
    alt: 'International Standards Certification',
  },
];

export const hiringPartners: PartnerItem[] = [
  { name: 'One Point One Solutions', initials: 'OP', logo: onePointOneLogo },
  { name: 'Flipkart', initials: 'FK', logo: flipkartLogo },
  { name: 'Teleperformance', initials: 'TP', logo: teleperformanceLogo },
  { name: 'I Energizers', initials: 'IE', logo: iEnergizersLogo },
  { name: 'Brain Insight', initials: 'BI', logo: brainInsightLogo },
  { name: 'TASA', initials: 'TA', logo: tasaLogo },
  { name: 'Hayagreeva Tech Solutions', initials: 'HT', logo: hayagreevaLogo, location: 'Hyderabad' },
  { name: 'Bright Service Solutions', initials: 'BS', logo: brightServiceLogo, location: 'Trichy' },
  { name: 'Startek', initials: 'ST', logo: startekLogo, location: 'Bangalore' },
  { name: 'Hyundai Motors', initials: 'HM', logo: hyundaiLogo },
  { name: 'VGM Consultants', initials: 'VG', logo: vgmLogo },
  { name: 'CVE & WD', initials: 'CW', logo: cveWdLogo },
  { name: 'Aditya Birla', initials: 'AB', logo: adityaBirlaLogo },
  { name: 'Power Switchgear Limited', initials: 'PS', logo: powerSwitchgearLogo },
  { name: 'Yazaki India Limited', initials: 'YI', logo: yazakiLogo },
  { name: 'MRF Tyres', initials: 'MR', logo: mrfLogo },
  { name: 'HFCL', initials: 'HF', logo: hfclLogo },
  { name: 'Simson Agro Care', initials: 'SA', logo: simsonAgroLogo },
  { name: 'VINSYS', initials: 'VI', logo: vinsysLogo },
  { name: 'Delphi', initials: 'DE', logo: delphiLogo },
];

export const partnerColleges: PartnerItem[] = [
  { name: 'Tagore College of Arts & Science', initials: 'TC', logo: tagoreLogo, location: 'Chennai' },
  { name: 'Alpha Arts and Science College', initials: 'AA', logo: alphaArtsLogo, location: 'Chennai' },
  { name: 'VISTAS', initials: 'VS', logo: vistasVelsLogo, location: 'Chennai' },
  { name: 'Lakshmi Bangaru Arts & Science College', initials: 'LB', logo: lakshmiBangaruLogo, location: 'Chengalpattu' },
  { name: 'Mohamed Sathak College', initials: 'MS', logo: mohamedSathakChennaiLogo, location: 'Chennai' },
  { name: "St. Joseph's College of Engineering", initials: 'SJ', logo: stJosephsLogo, location: 'Chennai' },
  { name: 'GRT Institute of Engineering & Technology', initials: 'GR', logo: grtInstituteLogo, location: 'Chennai' },
  { name: 'Mahendra Engineering College', initials: 'ME', logo: mahendraLogo, location: 'Salem' },
  { name: 'Saveetha University', initials: 'SU', logo: saveethaLogo, location: 'Chennai' },
  { name: 'Shreenivasa Engineering College', initials: 'SE', logo: shreenivasaLogo, location: 'Dharmapuri' },
  { name: 'Sathyabama University', initials: 'SB', logo: sathyabamaLogo, location: 'Chennai' },
  { name: 'TNAU', initials: 'TN', logo: tnauLogo, location: 'Madurai' },
  { name: 'Anna University', initials: 'AU', logo: annaUnivLogo, location: 'Chennai' },
  { name: 'KMG College', initials: 'KM', logo: kmgCollegeLogo, location: 'Vellore' },
  { name: 'Prince Engineering College', initials: 'PE', logo: princeEngineeringLogo, location: 'Chennai' },
  { name: 'UCE', initials: 'UC', logo: uceNagercoilLogo, location: 'Nagercoil' },
  { name: 'Dhanalakshmi Srinivasan College', initials: 'DS', logo: dhanalakshmiSrinivasanLogo, location: 'Trichy' },
  { name: 'Government Engineering College', initials: 'GE', logo: gecDharmapuriLogo, location: 'Dharmapuri' },
  { name: 'Varuvan Vadivelan College', initials: 'VV', logo: varuvanVadivelanLogo, location: 'Dharmapuri' },
  { name: 'SIT', initials: 'SI', logo: sitTrichyLogo, location: 'Trichy' },
  { name: 'Mohamed Sathak College', initials: 'MS', logo: mohamedSathakRamnadLogo, location: 'Ramanathapuram' },
  { name: 'Danish Ahmed College', initials: 'DA', logo: danishAhmedLogo, location: 'Chennai' },
  { name: 'MAM Engineering College', initials: 'MA', logo: mamEngineeringLogo, location: 'Andhra Pradesh' },
  { name: 'Vels Engineering College', initials: 'VE', logo: vistasVelsLogo, location: 'Chennai' },
  { name: 'Mailam Engineering College', initials: 'MC', logo: mailamLogo, location: 'Chennai' },
  { name: 'MGR University', initials: 'MG', logo: mgrUniversityLogo, location: 'Chennai' },
  { name: 'PSV College', initials: 'PS', logo: psvCollegeLogo, location: 'Krishnagiri' },
  { name: 'Nandha Engineering College', initials: 'NE', logo: nandhaLogo, location: 'Erode' },
  { name: 'CK College', initials: 'CK', logo: ckCollegeLogo, location: 'Cuddalore' },
  { name: 'AVS Group', initials: 'AV', logo: avsGroupLogo, location: 'Salem' },
  { name: 'University Engineering College', initials: 'UE', logo: uecTirunelveliLogo, location: 'Tirunelveli' },
  { name: 'The Kavery Engineering College', initials: 'KE', logo: kaveryEngineeringLogo, location: 'Salem' },
  { name: 'Annai Mathammal College', initials: 'AM', logo: annaiMathammalLogo, location: 'Namakkal' },
  { name: 'SVCET', initials: 'SV', logo: svcetLogo, location: 'Chittoor, Andhra Pradesh' },
];
