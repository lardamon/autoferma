import countries from "world-countries";
import "./seo.css";
import { AutofermaSite } from "./components/AutofermaSite";
import { SeoSection, SiteFooter } from "./components/SeoSection";

export type CountryOption = {
  code: string;
  name: string;
  lat: number;
  lng: number;
};

export default function Home() {
  const countryOptions: CountryOption[] = countries
    .filter((country) => country.cca2 && country.latlng?.length === 2)
    .map((country) => ({
      code: country.cca2,
      name: country.translations.rus?.common ?? country.name.common,
      lat: country.latlng[0],
      lng: country.latlng[1],
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "ru"));

  return (
    <>
      <AutofermaSite
        countries={countryOptions}
        initialCountry="AE"
      />
      <SeoSection />
      <SiteFooter />
    </>
  );
}
