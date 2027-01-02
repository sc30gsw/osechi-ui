/** @public */
export type PhoneInputCountryData = {
  /** The country's name in English. */
  readonly name: string;
  /** The two letters of ISO 3166-1, in lower case. */
  readonly iso2: string;
  /** The digits after `+`. */
  readonly dialCode: string;
  /** How a number is written after the dial code. Each dot takes a digit. */
  readonly format: string;
  /** The order among countries that share a dial code. The lowest one is chosen when no area code tells them apart. */
  readonly priority: number;
  /** The first digits that tell the country apart from others with its dial code. */
  readonly areaCodes: readonly string[] | null;
  /** The digit in front of a number inside the country, which an international number leaves out. */
  readonly nationalPrefix?: string;
};

const anyFormat = "... ... ... ... ..";

const rows = [
  "af|93|Afghanistan",
  "al|355|Albania",
  "dz|213|Algeria",
  "ad|376|Andorra",
  "ao|244|Angola",
  "ag|1268|Antigua and Barbuda",
  "ar|54|Argentina|(..) ........|||11 221 223 261 264 2652 280 2905 291 2920 2966 299 341 342 343 351 376 379 381 3833 385 387 388",
  "am|374|Armenia|.. ......",
  "aw|297|Aruba",
  "au|61|Australia|(..) .... ....|||2 3 4 7 8 02 03 04 07 08",
  "at|43|Austria",
  "az|994|Azerbaijan|(..) ... .. ..",
  "bs|1242|Bahamas",
  "bh|973|Bahrain",
  "bd|880|Bangladesh",
  "bb|1246|Barbados",
  "by|375|Belarus|(..) ... .. ..",
  "be|32|Belgium|... .. .. ..",
  "bz|501|Belize",
  "bj|229|Benin",
  "bt|975|Bhutan",
  "bo|591|Bolivia",
  "ba|387|Bosnia and Herzegovina",
  "bw|267|Botswana",
  "br|55|Brazil|(..) .........",
  "io|246|British Indian Ocean Territory",
  "bn|673|Brunei",
  "bg|359|Bulgaria",
  "bf|226|Burkina Faso",
  "bi|257|Burundi",
  "kh|855|Cambodia",
  "cm|237|Cameroon",
  "ca|1|Canada|(...) ...-....|1||204 226 236 249 250 289 306 343 365 387 403 416 418 431 437 438 450 506 514 519 548 579 581 587 604 613 639 647 672 705 709 742 778 780 782 807 819 825 867 873 902 905",
  "cv|238|Cape Verde",
  "bq|599|Caribbean Netherlands||1",
  "cf|236|Central African Republic",
  "td|235|Chad",
  "cl|56|Chile",
  "cn|86|China|..-.........",
  "co|57|Colombia|... ... ....",
  "km|269|Comoros",
  "cd|243|Congo",
  "cg|242|Congo",
  "cr|506|Costa Rica|....-....",
  "ci|225|Côte d'Ivoire|.. .. .. ..",
  "hr|385|Croatia",
  "cu|53|Cuba",
  "cw|599|Curaçao",
  "cy|357|Cyprus|.. ......",
  "cz|420|Czech Republic|... ... ...",
  "dk|45|Denmark|.. .. .. ..",
  "dj|253|Djibouti",
  "dm|1767|Dominica",
  "do|1|Dominican Republic||2||809 829 849",
  "ec|593|Ecuador",
  "eg|20|Egypt",
  "sv|503|El Salvador|....-....",
  "gq|240|Equatorial Guinea",
  "er|291|Eritrea",
  "ee|372|Estonia|.... ......",
  "et|251|Ethiopia",
  "fj|679|Fiji",
  "fi|358|Finland|.. ... .. ..",
  "fr|33|France|. .. .. .. ..||0",
  "gf|594|French Guiana",
  "pf|689|French Polynesia",
  "ga|241|Gabon",
  "gm|220|Gambia",
  "ge|995|Georgia",
  "de|49|Germany|.... ........||0",
  "gh|233|Ghana",
  "gr|30|Greece",
  "gd|1473|Grenada",
  "gp|590|Guadeloupe",
  "gu|1671|Guam",
  "gt|502|Guatemala|....-....",
  "gn|224|Guinea",
  "gw|245|Guinea-Bissau",
  "gy|592|Guyana",
  "ht|509|Haiti|....-....",
  "hn|504|Honduras",
  "hk|852|Hong Kong|.... ....",
  "hu|36|Hungary",
  "is|354|Iceland|... ....",
  "in|91|India|.....-.....",
  "id|62|Indonesia",
  "ir|98|Iran|... ... ....",
  "iq|964|Iraq",
  "ie|353|Ireland|.. .......",
  "il|972|Israel|... ... ....",
  "it|39|Italy|... .......",
  "jm|1876|Jamaica",
  "jp|81|Japan|.. .... ....",
  "jo|962|Jordan",
  "kz|7|Kazakhstan|... ...-..-..|1|8|7",
  "ke|254|Kenya",
  "ki|686|Kiribati",
  "xk|383|Kosovo",
  "kw|965|Kuwait",
  "kg|996|Kyrgyzstan|... ... ...",
  "la|856|Laos",
  "lv|371|Latvia|.. ... ...",
  "lb|961|Lebanon",
  "ls|266|Lesotho",
  "lr|231|Liberia",
  "ly|218|Libya",
  "li|423|Liechtenstein",
  "lt|370|Lithuania",
  "lu|352|Luxembourg",
  "mo|853|Macau",
  "mk|389|Macedonia",
  "mg|261|Madagascar",
  "mw|265|Malawi",
  "my|60|Malaysia|..-....-....",
  "mv|960|Maldives",
  "ml|223|Mali",
  "mt|356|Malta",
  "mh|692|Marshall Islands",
  "mq|596|Martinique",
  "mr|222|Mauritania",
  "mu|230|Mauritius",
  "mx|52|Mexico|... ... ....|||55 81 33 656 664 998 774 229",
  "fm|691|Micronesia",
  "md|373|Moldova|(..) ..-..-..",
  "mc|377|Monaco",
  "mn|976|Mongolia",
  "me|382|Montenegro",
  "ma|212|Morocco",
  "mz|258|Mozambique",
  "mm|95|Myanmar",
  "na|264|Namibia",
  "nr|674|Nauru",
  "np|977|Nepal",
  "nl|31|Netherlands|.. ........",
  "nc|687|New Caledonia",
  "nz|64|New Zealand|...-...-....",
  "ni|505|Nicaragua",
  "ne|227|Niger",
  "ng|234|Nigeria",
  "kp|850|North Korea",
  "no|47|Norway|... .. ...",
  "om|968|Oman",
  "pk|92|Pakistan|...-.......",
  "pw|680|Palau",
  "ps|970|Palestine",
  "pa|507|Panama",
  "pg|675|Papua New Guinea",
  "py|595|Paraguay",
  "pe|51|Peru",
  "ph|63|Philippines|.... .......",
  "pl|48|Poland|...-...-...",
  "pt|351|Portugal",
  "pr|1|Puerto Rico||3||787 939",
  "qa|974|Qatar",
  "re|262|Réunion",
  "ro|40|Romania",
  "ru|7|Russia|(...) ...-..-..||8",
  "rw|250|Rwanda",
  "kn|1869|Saint Kitts and Nevis",
  "lc|1758|Saint Lucia",
  "vc|1784|Saint Vincent and the Grenadines",
  "ws|685|Samoa",
  "sm|378|San Marino",
  "st|239|São Tomé and Príncipe",
  "sa|966|Saudi Arabia",
  "sn|221|Senegal",
  "rs|381|Serbia",
  "sc|248|Seychelles",
  "sl|232|Sierra Leone",
  "sg|65|Singapore|....-....",
  "sk|421|Slovakia",
  "si|386|Slovenia",
  "sb|677|Solomon Islands",
  "so|252|Somalia",
  "za|27|South Africa",
  "kr|82|South Korea|... .... ....",
  "ss|211|South Sudan",
  "es|34|Spain|... ... ...",
  "lk|94|Sri Lanka",
  "sd|249|Sudan",
  "sr|597|Suriname",
  "sz|268|Swaziland",
  "se|46|Sweden|(...) ...-...",
  "ch|41|Switzerland|.. ... .. ..",
  "sy|963|Syria",
  "tw|886|Taiwan",
  "tj|992|Tajikistan",
  "tz|255|Tanzania",
  "th|66|Thailand",
  "tl|670|Timor-Leste",
  "tg|228|Togo",
  "to|676|Tonga",
  "tt|1868|Trinidad and Tobago",
  "tn|216|Tunisia",
  "tr|90|Turkey|... ... .. ..",
  "tm|993|Turkmenistan",
  "tv|688|Tuvalu",
  "ug|256|Uganda",
  "ua|380|Ukraine|(..) ... .. ..",
  "ae|971|United Arab Emirates",
  "gb|44|United Kingdom|.... ......||0",
  "us|1|United States|(...) ...-....|||907 205 251 256 334 479 501 870 480 520 602 623 928 209 213 310 323 408 415 510 530 559 562 619 626 650 661 707 714 760 805 818 831 858 909 916 925 949 951 303 719 970 203 860 202 302 239 305 321 352 386 407 561 727 772 813 850 863 904 941 954 229 404 478 706 770 912 808 319 515 563 641 712 208 217 309 312 618 630 708 773 815 847 219 260 317 574 765 812 316 620 785 913 270 502 606 859 225 318 337 504 985 413 508 617 781 978 301 410 207 231 248 269 313 517 586 616 734 810 906 989 218 320 507 612 651 763 952 314 417 573 636 660 816 228 601 662 406 252 336 704 828 910 919 701 308 402 603 201 609 732 856 908 973 505 575 702 775 212 315 516 518 585 607 631 716 718 845 914 216 330 419 440 513 614 740 937 405 580 918 503 541 215 412 570 610 717 724 814 401 803 843 864 605 423 615 731 865 901 931 210 214 254 281 325 361 409 432 512 713 806 817 830 903 915 936 940 956 972 979 435 801 276 434 540 703 757 804 802 206 253 360 425 509 262 414 608 715 920 304 307",
  "uy|598|Uruguay",
  "uz|998|Uzbekistan|.. ... .. ..",
  "vu|678|Vanuatu",
  "va|39|Vatican City|.. .... ....|1",
  "ve|58|Venezuela",
  "vn|84|Vietnam",
  "ye|967|Yemen",
  "zm|260|Zambia",
  "zw|263|Zimbabwe",
  "as|1684|American Samoa",
  "ai|1264|Anguilla",
  "bm|1441|Bermuda",
  "vg|1284|British Virgin Islands",
  "ky|1345|Cayman Islands",
  "ck|682|Cook Islands",
  "fk|500|Falkland Islands",
  "fo|298|Faroe Islands",
  "gi|350|Gibraltar",
  "gl|299|Greenland",
  "je|44|Jersey|.... ......",
  "ms|1664|Montserrat",
  "nu|683|Niue",
  "nf|672|Norfolk Island",
  "mp|1670|Northern Mariana Islands",
  "bl|590|Saint Barthélemy||1",
  "sh|290|Saint Helena",
  "mf|590|Saint Martin||2",
  "pm|508|Saint Pierre and Miquelon",
  "sx|1721|Sint Maarten",
  "tk|690|Tokelau",
  "tc|1649|Turks and Caicos Islands",
  "vi|1340|U.S. Virgin Islands",
  "wf|681|Wallis and Futuna",
] as const;

const countryIn = (row: string): PhoneInputCountryData => {
  const [iso2 = "", dialCode = "", name = "", format, priority, nationalPrefix, areaCodes] =
    row.split("|");
  return {
    name,
    iso2,
    dialCode,
    format: format || anyFormat,
    priority: Number(priority || 0),
    areaCodes: areaCodes?.split(" ") ?? null,
    nationalPrefix: nationalPrefix || undefined,
  };
};

export const phoneCountries: readonly PhoneInputCountryData[] = rows.map(countryIn);

type CountryChoice = {
  readonly onlyCountries?: readonly string[];
  readonly excludeCountries?: readonly string[];
  readonly preferredCountries?: readonly string[];
};

const codesIn = (list: readonly string[] | undefined) =>
  new Set(list?.map((code) => code.toLowerCase()));

const inTheOrderOf = (codes: ReadonlySet<string>, countries: readonly PhoneInputCountryData[]) =>
  [...codes].flatMap((code) => countries.find(({ iso2 }) => iso2 === code) ?? []);

export function offeredCountries({
  onlyCountries,
  excludeCountries,
  preferredCountries,
}: CountryChoice) {
  const only = codesIn(onlyCountries);
  const excluded = codesIn(excludeCountries);
  const countries = (only.size > 0 ? inTheOrderOf(only, phoneCountries) : phoneCountries).filter(
    ({ iso2 }) => !excluded.has(iso2),
  );
  const preferred = inTheOrderOf(codesIn(preferredCountries), countries);
  return { countries, preferred, others: countries.filter((one) => !preferred.includes(one)) };
}

export function searchedCountries(
  countries: readonly PhoneInputCountryData[],
  search: string,
  labelOf: (country: PhoneInputCountryData) => string = ({ name }) => name,
): readonly PhoneInputCountryData[] {
  const term = search.toLowerCase().trim().replace(/^\+/, "");
  const found = countries.filter(
    (country) =>
      country.iso2 === term ||
      country.dialCode.includes(term) ||
      [country.name, labelOf(country)].some((name) => name.toLowerCase().includes(term)),
  );
  if (!/^\d+$/.test(term)) return found;
  const placeOf = ({ dialCode }: PhoneInputCountryData) => {
    if (dialCode === term) return 0;
    return dialCode.startsWith(term) ? 1 : 2;
  };
  return found.toSorted((one, other) => placeOf(one) - placeOf(other));
}
