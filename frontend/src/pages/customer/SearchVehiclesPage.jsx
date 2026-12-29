import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Search,
  MapPin,
  Calendar,
  Users,
  CarFront,
  Clock,
  Fuel,
  CheckCircle2,
  ArrowRight,
  Route as RouteIcon,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { EmptyState, PageLoader } from '../../components/ui/Feedback';
import { formatCurrency, getTodayStr, getTomorrowStr } from '../../utils/formatters';

const SearchVehiclesPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [citiesData, setCitiesData] = useState({ sources: [], destinationMap: {} });
  const [source, setSource] = useState(searchParams.get('source') || '');
  const [destination, setDestination] = useState(searchParams.get('destination') || '');
  const [journeyDate, setJourneyDate] = useState(searchParams.get('journeyDate') || getTomorrowStr());
  const [type, setType] = useState(searchParams.get('type') || '');
  const [noOfPassengers, setNoOfPassengers] = useState(Number(searchParams.get('noOfPassengers')) || 2);

  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [bookedCount, setBookedCount] = useState(0);

  const executeSearch = useCallback(async (params) => {
    if (!params.source || !params.destination || !params.journeyDate) return;
    setSearching(true);
    try {
      const qs = new URLSearchParams({
        source: params.source,
        destination: params.destination,
        journeyDate: params.journeyDate,
        noOfPassengers: String(params.noOfPassengers || 1),
      });
      if (params.type) qs.set('type', params.type);

      const res = await api.get(`/vehicles/search?${qs.toString()}`);
      setResults(res.data.data || []);
      setRouteInfo(res.data.route);
      setBookedCount(res.data.bookedCountOnDate || 0);
    } catch (err) {
      setResults([]);
      setRouteInfo(null);
      toast.error(getErrorMessage(err, 'No matching route found.'));
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    api.get('/routes/cities').then((res) => {
      const d = res.data;
      setCitiesData(d);

      const urlSrc = searchParams.get('source');
      const urlDst = searchParams.get('destination');
      if (urlSrc && urlDst) {
        setSource(urlSrc);
        setDestination(urlDst);
        executeSearch({
          source: urlSrc,
          destination: urlDst,
          journeyDate: searchParams.get('journeyDate') || getTomorrowStr(),
          type: searchParams.get('type') || '',
          noOfPassengers: Number(searchParams.get('noOfPassengers')) || 2,
        });
      } else if (d.sources?.length) {
        const defaultSrc = d.sources[0];
        const defaultDst = d.destinationMap[defaultSrc]?.[0]?.destination || '';
        setSource(defaultSrc);
        setDestination(defaultDst);
      }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const destOptions = citiesData.destinationMap?.[source] || [];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!source || !destination) {
      toast.error('Please select both source and destination cities.');
      return;
    }
    const nextParams = {
      source,
      destination,
      journeyDate,
      noOfPassengers: String(noOfPassengers),
    };
    if (type) nextParams.type = type;
    setSearchParams(nextParams);
    executeSearch({ source, destination, journeyDate, type, noOfPassengers });
  };

  const handleSelectVehicle = (vehicle) => {
    const state = {
      vehicle,
      route: routeInfo,
      journeyDate,
      noOfPassengers,
    };
    navigate(`/customer/book/${vehicle.vehicleId}/${routeInfo.routeId}`, { state });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Search Available Vehicles</h1>
        <p className="mt-1 text-sm text-slate-500">
          One-way daily cab search. Only unbooked vehicles matching your seating requirement are displayed.
        </p>
      </div>

      {/* Search Bar Card */}
      <form onSubmit={handleSubmit} className="card-surface p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="input-label">Source</label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-teal-600" />
              <select
                value={source}
                onChange={(e) => {
                  const s = e.target.value;
                  setSource(s);
                  setDestination(citiesData.destinationMap?.[s]?.[0]?.destination || '');
                }}
                className="input-field pl-9"
                required
              >
                <option value="">Origin</option>
                {citiesData.sources.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="input-label">Destination</label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-navy-700" />
              <select
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="input-field pl-9"
                required
              >
                <option value="">Destination</option>
                {destOptions.map((d) => (
                  <option key={d.routeId} value={d.destination}>{d.destination}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="input-label">Journey Date</label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="date"
                min={getTodayStr()}
                value={journeyDate}
                onChange={(e) => setJourneyDate(e.target.value)}
                className="input-field pl-9"
                required
              />
            </div>
          </div>

          <div>
            <label className="input-label">Vehicle Type</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className="input-field">
              <option value="">All (AC & Non-AC)</option>
              <option value="AC">AC Only</option>
              <option value="Non-AC">Non-AC Only</option>
            </select>
          </div>

          <div>
            <label className="input-label">Passengers</label>
            <div className="relative">
              <Users className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="number"
                min={1}
                max={25}
                value={noOfPassengers}
                onChange={(e) => setNoOfPassengers(Number(e.target.value) || 1)}
                className="input-field pl-9"
                required
              />
            </div>
          </div>

          <div className="flex items-end">
            <Button type="submit" loading={searching} className="w-full h-[42px]">
              <Search className="h-4 w-4" />
              Search Cabs
            </Button>
          </div>
        </div>
      </form>

      {/* Route Summary Banner */}
      {routeInfo && !searching && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl bg-navy-900 px-6 py-4 text-white sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300">
              <RouteIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-lg font-extrabold">
                {routeInfo.source} <span className="text-teal-400">→</span> {routeInfo.destination}
              </p>
              <p className="text-xs text-slate-300">
                Route ID: {routeInfo.routeId} • Distance: <strong>{routeInfo.distance} km</strong> • Est. Duration: <strong>{routeInfo.travelDuration} hrs</strong>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="rounded-full bg-white/10 px-3 py-1 font-medium">
              {results?.length || 0} available
            </span>
            {bookedCount > 0 && (
              <span className="rounded-full bg-amber-500/20 px-3 py-1 font-medium text-amber-200">
                {bookedCount} already booked on {journeyDate}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Results */}
      {searching ? (
        <PageLoader label="Checking real-time vehicle availability..." />
      ) : results === null ? (
        <EmptyState
          icon={Search}
          title="Select your route and journey date"
          description="Choose a source, destination, date, and passenger count above to view live available cabs with exact fares."
        />
      ) : results.length === 0 ? (
        <EmptyState
          icon={CarFront}
          title="No vehicles available for these filters"
          description="All matching vehicles may already be booked on this date or have fewer seats than required. Try another date, vehicle type, or lower passenger count."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {results.map((v) => (
            <div
              key={v.vehicleId}
              className="card-surface flex flex-col justify-between p-5 transition hover:border-teal-400 hover:shadow-lg"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 text-teal-400">
                      <CarFront className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-navy-900">{v.name}</h3>
                      <p className="text-xs font-mono text-slate-500">
                        {v.vehicleId} • {v.registrationNumber}
                      </p>
                    </div>
                  </div>
                  <Badge variant={v.type}>{v.type}</Badge>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
                    <Users className="h-3.5 w-3.5 text-teal-600" />
                    {v.seatingCapacity} Seats
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
                    <Fuel className="h-3.5 w-3.5 text-teal-600" />
                    {v.fuelType}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium">
                    <Clock className="h-3.5 w-3.5 text-teal-600" />
                    {v.category}
                  </span>
                </div>

                {v.features?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {v.features.slice(0, 4).map((f) => (
                      <span key={f} className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <CheckCircle2 className="h-3 w-3 text-teal-500" /> {f}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">
                      {routeInfo.distance} km × ₹{v.farePerKm}/km
                    </p>
                    <p className="font-display text-2xl font-extrabold text-navy-900">
                      {formatCurrency(v.estimatedFare)}
                    </p>
                  </div>
                  <Button onClick={() => handleSelectVehicle(v)}>
                    Book Now
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchVehiclesPage;
